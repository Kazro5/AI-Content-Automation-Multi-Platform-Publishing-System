import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  FileImage,
  FileVideo,
  Hash,
  ChevronRight,
  Sparkles,
  Instagram,
  Twitter,
  Linkedin,
  Video,
  Clock,
  Edit,
  Calendar,
  AlertTriangle
} from 'lucide-react';

export default function UploadScreen({ onProcessPost, token, onSessionExpired }) {
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  
  // New features: Generation Mode and Custom Scheduling
  const [genMode, setGenMode] = useState('ai'); // 'ai' or 'manual'
  const [scheduleType, setScheduleType] = useState('now'); // 'now' or 'scheduled'
  const [customTime, setCustomTime] = useState(() => {
    // Default to tomorrow at 9:00 AM
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    // Format to yyyy-MM-ddThh:mm
    const pad = (n) => n.toString().padStart(2, '0');
    return `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth()+1)}-${pad(tomorrow.getDate())}T${pad(tomorrow.getHours())}:${pad(tomorrow.getMinutes())}`;
  });

  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const platforms = [
    { id: 'Instagram', name: 'Instagram', icon: Instagram, color: 'text-pink-500 bg-pink-500/10 border-pink-500/20' },
    { id: 'TikTok', name: 'TikTok', icon: Video, color: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20' },
    { id: 'Twitter/X', name: 'X / Twitter', icon: Twitter, color: 'text-white bg-slate-800 border-slate-700' },
    { id: 'LinkedIn', name: 'LinkedIn', icon: Linkedin, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' },
  ];

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    const isImage = selectedFile.type.startsWith('image/');
    const isVideo = selectedFile.type.startsWith('video/');
    
    if (isImage || isVideo) {
      setFile(selectedFile);
    } else {
      alert('Please upload an image or video file.');
    }
  };

  const togglePlatform = (id) => {
    setSelectedPlatforms(prev => 
      prev.includes(id) 
        ? prev.filter(p => p !== id) 
        : [...prev, id]
    );
  };

  const onButtonClick = () => {
    fileInputRef.current.click();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (selectedPlatforms.length === 0) {
      alert('Please select at least one platform.');
      return;
    }

    setLoading(true);
    setLoadingStep(0);

    let formattedTime = 'Publish Immediately';
    if (scheduleType === 'scheduled') {
      const date = new Date(customTime);
      formattedTime = date.toLocaleString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric', 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    }

    // Connect to backend API
    try {
      setLoadingStep(1); // Scanning assets...
      const payload = {
        title: file ? file.name : "Post Campaign",
        original_caption: caption,
        media_url: file ? file.name : "",
        content_type: file ? (file.type.startsWith('video/') ? 'video' : 'image') : 'text',
        media_type: file ? (file.type.startsWith('video/') ? 'video' : 'image') : 'text',
        status: "draft",
        platforms: selectedPlatforms.map(p => p.toLowerCase()),
        tone: "viral",
        media_analysis: {
          type: file ? (file.type.startsWith('video/') ? 'video' : 'image') : 'text',
          summary: "Auto-generated preview of uploaded content",
          mood: "viral",
          objects: hashtags ? hashtags.split(',').map(h => h.trim()).filter(h => h) : ["tech", "innovation"]
        }
      };

      const response = await fetch("http://localhost:9000/api/v1/posts/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.status === 401) {
        setLoading(false);
        onSessionExpired();
        return;
      }

      if (!response.ok) {
        let detail = `Server error (${response.status})`;
        try {
          const body = await response.json();
          detail = body.detail || detail;
        } catch {
          // response wasn't JSON, keep the generic detail
        }
        throw new Error(detail);
      }

      setLoadingStep(3); // Analyzing audience peak times...
      const postResult = await response.json();

      let aiGeneratedContent = {};

      if (genMode === 'ai') {
        // Trigger AI Generation
        try {
          const genResponse = await fetch(`http://localhost:9000/api/v1/posts/${postResult.id}/generate`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
              title: payload.title,
              caption: payload.original_caption,
              media_url: payload.media_url,
              platforms: payload.platforms,
              tone: payload.tone
            })
          });

          if (genResponse.ok) {
            const genResult = await genResponse.json();
            aiGeneratedContent = genResult.captions || {};
            // You can also use genResult.recommended_times here if desired
          } else {
            console.error("AI generation failed with status", genResponse.status);
          }
        } catch (genErr) {
          console.error("AI generation request failed", genErr);
        }
      }

      onProcessPost({
        postId: postResult.id,
        caption: postResult.original_caption,
        hashtags: postResult.media_tags ? JSON.parse(postResult.media_tags).join(', ') : hashtags,
        platforms: selectedPlatforms,
        fileName: file ? file.name : 'Sample Media File',
        fileType: postResult.media_type,
        fileUrl: file ? URL.createObjectURL(file) : null,
        genMode,
        scheduleTime: formattedTime,
        aiGeneratedContent: aiGeneratedContent
      });

      setLoading(false);
      navigate('/dashboard/preview');
    } catch (err) {
      console.error("Backend API request failed:", err);
      setLoading(false);
      setError(err.message || 'Failed to create the post. Please try again.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 relative">
      <div className="mb-8">
        <h2 className="text-3xl font-extrabold text-white tracking-tight">Create & Publish</h2>
        <p className="text-slate-400 mt-1">Upload your media, choose your writing method, and schedule the delivery time.</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-rose-950/30 border border-rose-800/50 text-rose-200 text-sm rounded-lg flex items-start space-x-2.5">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-slate-900/80 border border-slate-800 p-12 rounded-2xl flex flex-col items-center justify-center text-center backdrop-blur-xl h-[450px]">
          <div className="relative mb-8">
            <div className="w-16 h-16 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <Sparkles className="w-6 h-6 text-brand-400 animate-pulse" />
            </div>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">
            {genMode === 'ai' ? 'Running AI Engine Pipeline' : 'Structuring Content Pipeline'}
          </h3>
          <p className="text-brand-400 font-medium text-sm animate-pulse max-w-md">
            {(genMode === 'ai' ? [
              'Scanning uploaded assets for visual context...',
              'Structuring creative drafts with GGUF model...',
              'Tailoring captions and tone for selected networks...',
              'Analyzing audience peak times for publication...',
              'Finalizing dashboard previews...'
            ] : [
              'Preparing asset pipeline mappings...',
              'Analyzing user-provided captions...',
              'Syncing media objects metadata...',
              'Validating scheduled time triggers...',
              'Structuring final layout outputs...'
            ])[loadingStep]}
          </p>
          <div className="mt-8 w-64 bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-brand-500 h-full transition-all duration-700 ease-out" 
              style={{ width: `${((loadingStep + 1) / 5) * 100}%` }}
            />
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Media Drag & Drop Zone */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-4">1. Upload Asset</h3>
            <div 
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={onButtonClick}
              className={`border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center cursor-pointer transition-all ${
                dragActive 
                  ? 'border-brand-500 bg-brand-500/5' 
                  : 'border-slate-800 hover:border-slate-700 bg-slate-950/40 hover:bg-slate-950/70'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*,video/*"
                onChange={handleFileChange}
              />
              
              {file ? (
                <div className="flex flex-col items-center space-y-3">
                  <div className="p-4 bg-brand-500/10 rounded-full text-brand-400">
                    {file.type.startsWith('video/') ? <FileVideo className="w-8 h-8" /> : <FileImage className="w-8 h-8" />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white truncate max-w-xs">{file.name}</p>
                    <p className="text-xs text-slate-500 mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                  {file.type.startsWith('image/') && (
                    <img 
                      src={URL.createObjectURL(file)} 
                      alt="Preview" 
                      className="mt-4 max-h-40 rounded-lg border border-slate-800 object-cover"
                    />
                  )}
                  <button 
                    type="button" 
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="text-xs text-red-400 hover:text-red-300 font-medium pt-2 underline"
                  >
                    Change media asset
                  </button>
                </div>
              ) : (
                <>
                  <div className="p-4 bg-slate-900 rounded-full text-slate-400 mb-4 border border-slate-800">
                    <Upload className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-semibold text-slate-300">
                    Drag and drop your image or video here, or <span className="text-brand-400 underline">browse</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-2">Supports High-Res JPG, PNG, MP4 up to 50MB</p>
                </>
              )}
            </div>
          </div>

          {/* Toggle Generation Mode */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-2">2. Content Mode Selection</h3>
            <p className="text-xs text-slate-500 mb-4">Choose whether you want AI to automatically rewrite your caption for each platform, or use your manual copy directly.</p>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setGenMode('ai')}
                className={`p-4 rounded-xl border text-left flex items-start space-x-3 transition-all ${
                  genMode === 'ai'
                    ? 'border-brand-500 bg-brand-500/10 shadow-lg shadow-brand-500/5'
                    : 'border-slate-800 hover:border-slate-700 bg-slate-950/20'
                }`}
              >
                <div className={`p-2.5 rounded-lg shrink-0 ${genMode === 'ai' ? 'text-brand-400 bg-brand-500/20' : 'text-slate-500 bg-slate-900'}`}>
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">AI Auto-Writer</h4>
                  <p className="text-[11px] text-slate-500 mt-1">Automatically translate and optimize your message style for LinkedIn, X, Instagram & TikTok.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setGenMode('manual')}
                className={`p-4 rounded-xl border text-left flex items-start space-x-3 transition-all ${
                  genMode === 'manual'
                    ? 'border-brand-500 bg-brand-500/10 shadow-lg shadow-brand-500/5'
                    : 'border-slate-800 hover:border-slate-700 bg-slate-950/20'
                }`}
              >
                <div className={`p-2.5 rounded-lg shrink-0 ${genMode === 'manual' ? 'text-brand-400 bg-brand-500/20' : 'text-slate-500 bg-slate-900'}`}>
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Manual Custom Copy</h4>
                  <p className="text-[11px] text-slate-500 mt-1">Use your typed message exactly as-is for the publishing previews without any AI adaptations.</p>
                </div>
              </button>
            </div>
          </div>

          {/* Caption & Idea text fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-white mb-2">3. Post Message</h3>
                <p className="text-xs text-slate-500 mb-4">
                  {genMode === 'ai' ? 'Provide a core topic and our GGUF engine will rewrite it.' : 'Type the exact message body to post across channels.'}
                </p>
              </div>
              <textarea
                rows="4"
                placeholder={genMode === 'ai' ? "Ex: We just launched our new open-source product pipeline..." : "Type your manual publication copy here..."}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white placeholder-slate-650 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all text-sm resize-none"
                required
              />
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-white mb-2">4. Primary Hashtags</h3>
                <p className="text-xs text-slate-500 mb-4">Enter keywords separated by commas. AI will append related terms in Auto-Writer mode.</p>
              </div>
              <div className="relative">
                <span className="absolute top-3 left-3 text-slate-500">
                  <Hash className="w-5 h-5" />
                </span>
                <textarea
                  rows="4"
                  placeholder="tech, productivity, buildinpublic"
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3 py-3 text-white placeholder-slate-650 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all text-sm resize-none"
                />
              </div>
            </div>
          </div>

          {/* Time Scheduling Picker */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-2">5. Publishing Schedule</h3>
            <p className="text-xs text-slate-500 mb-4">Select when you want this post to go live.</p>
            <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6 bg-slate-950 p-4 rounded-xl border border-slate-850">
              <div className="flex items-center space-x-4">
                <button
                  type="button"
                  onClick={() => setScheduleType('now')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-all ${
                    scheduleType === 'now'
                      ? 'bg-brand-600 border-brand-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Publish Immediately
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleType('scheduled')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-all ${
                    scheduleType === 'scheduled'
                      ? 'bg-brand-600 border-brand-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Schedule Post
                </button>
              </div>

              {scheduleType === 'scheduled' && (
                <div className="flex items-center space-x-3 w-full md:w-auto">
                  <Calendar className="w-5 h-5 text-brand-400 shrink-0" />
                  <input
                    type="datetime-local"
                    value={customTime}
                    onChange={(e) => setCustomTime(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 w-full md:w-auto"
                    required
                  />
                </div>
              )}
            </div>
          </div>

          {/* Platform Multi-Select Checkbox group */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-2">6. Target Social Networks</h3>
            <p className="text-xs text-slate-500 mb-4">Select the social channels where you want this post to be distributed.</p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {platforms.map((platform) => {
                const isSelected = selectedPlatforms.includes(platform.id);
                return (
                  <button
                    key={platform.id}
                    type="button"
                    onClick={() => togglePlatform(platform.id)}
                    className={`flex flex-col items-start p-4 rounded-xl border text-left transition-all ${
                      isSelected 
                        ? 'border-brand-500 bg-brand-500/10 shadow-lg shadow-brand-500/5' 
                        : 'border-slate-800 hover:border-slate-700 bg-slate-950/20 hover:bg-slate-950/40'
                    }`}
                  >
                    <div className={`p-2.5 rounded-lg mb-3 ${platform.color} border`}>
                      <platform.icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-semibold text-white">{platform.name}</span>
                    <span className="text-[10px] text-slate-500 mt-1">
                      {isSelected ? 'Selected' : 'Idle'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action button */}
          <div className="flex justify-end pt-4">
            <button
              type="submit"
              className="bg-brand-600 hover:bg-brand-500 text-white font-semibold px-8 py-3.5 rounded-xl shadow-lg shadow-brand-600/20 hover:shadow-brand-500/30 transition-all flex items-center space-x-2 text-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>Process with AI & Publish</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </form>
      )}
    </div>
  );
}
