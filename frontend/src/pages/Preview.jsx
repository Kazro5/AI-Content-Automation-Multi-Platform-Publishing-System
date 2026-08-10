import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  Edit2, 
  Check, 
  Send, 
  Calendar, 
  Hash, 
  Instagram, 
  Twitter, 
  Linkedin, 
  Video, 
  Clock,
  User,
  Heart,
  MessageCircle,
  Bookmark,
  Share2
} from 'lucide-react';

export default function PreviewScreen({ currentPost, onPublishPost }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [editHashtags, setEditHashtags] = useState('');
  const [editTime, setEditTime] = useState('');
  const [aiData, setAiData] = useState({});

  // Default mock fallback post if user directly navigates here
  const defaultPost = {
    caption: "Just completed our automated workflow integration! Connecting multi-platform publishing pipelines with OpenAI and n8n webhooks makes distribution painless.",
    hashtags: "automation, productivity, code, nodejs",
    platforms: ["Instagram", "Twitter/X", "LinkedIn", "TikTok"],
    fileName: "tech_workflow.png",
    fileType: "image",
    fileUrl: null,
    genMode: 'ai',
    scheduleTime: 'Publish Immediately'
  };

  const post = currentPost || defaultPost;

  // Generate platform-specific versions based on input and mode
  useEffect(() => {
    const rawCaption = post.caption;
    const rawTags = post.hashtags.split(',').map(t => t.trim().replace('#', '')).filter(Boolean);
    
    const formattedTags = (platformTags) => {
      return [...rawTags, ...platformTags].map(t => `#${t}`).join(' ');
    };

    const scheduledTimeLabel = post.scheduleTime || 'Publish Immediately';

    let data = {};

    if (post.aiGeneratedContent && Object.keys(post.aiGeneratedContent).length > 0) {
      // Use real AI generated copies returned by backend
      const manualTags = rawTags.map(t => `#${t}`).join(' ');
      data = {
        Instagram: {
          caption: post.aiGeneratedContent['Instagram'] || rawCaption,
          hashtags: manualTags,
          recommendedTime: scheduledTimeLabel,
          engagementScore: 'AI Generated'
        },
        'Twitter/X': {
          caption: post.aiGeneratedContent['Twitter/X'] || rawCaption,
          hashtags: manualTags,
          recommendedTime: scheduledTimeLabel,
          engagementScore: 'AI Generated'
        },
        LinkedIn: {
          caption: post.aiGeneratedContent['LinkedIn'] || rawCaption,
          hashtags: manualTags,
          recommendedTime: scheduledTimeLabel,
          engagementScore: 'AI Generated'
        },
        TikTok: {
          caption: post.aiGeneratedContent['TikTok'] || rawCaption,
          hashtags: manualTags,
          recommendedTime: scheduledTimeLabel,
          engagementScore: 'AI Generated'
        }
      };
    } else if (post.genMode === 'manual') {
      // Manual copy mode: keep caption and hashtags exactly as typed for all platforms
      const manualTags = rawTags.map(t => `#${t}`).join(' ');
      data = {
        Instagram: {
          caption: rawCaption,
          hashtags: manualTags,
          recommendedTime: scheduledTimeLabel,
          engagementScore: 'Manual'
        },
        'Twitter/X': {
          caption: rawCaption,
          hashtags: manualTags,
          recommendedTime: scheduledTimeLabel,
          engagementScore: 'Manual'
        },
        LinkedIn: {
          caption: rawCaption,
          hashtags: manualTags,
          recommendedTime: scheduledTimeLabel,
          engagementScore: 'Manual'
        },
        TikTok: {
          caption: rawCaption,
          hashtags: manualTags,
          recommendedTime: scheduledTimeLabel,
          engagementScore: 'Manual'
        }
      };
    } else {
      // AI Auto-Writer mode: generate platform-specific versions
      data = {
        Instagram: {
          caption: `✨ Visual Showcase ✨\n\n${rawCaption}\n\nRead the full configuration in our profile bio! 🚀`,
          hashtags: formattedTags(['visualdev', 'instacode', 'workflow', 'automationsystem']),
          recommendedTime: scheduledTimeLabel !== 'Publish Immediately' ? scheduledTimeLabel : 'Today at 6:45 PM (Peak Engagement)',
          engagementScore: '92%'
        },
        'Twitter/X': {
          caption: `🚀 Big news! ${rawCaption.substring(0, 180)}...\n\nBuilt with FastAPI, React & n8n. Check out the setup 👇`,
          hashtags: formattedTags(['buildinpublic', 'automation', 'n8n']),
          recommendedTime: scheduledTimeLabel !== 'Publish Immediately' ? scheduledTimeLabel : 'Tomorrow at 10:15 AM (Audience Active)',
          engagementScore: '87%'
        },
        LinkedIn: {
          caption: `💼 Professional Update:\n\nI am excited to share that we have completed the development and boilerplate setup of our new AI Content Automation system.\n\n${rawCaption}\n\nKey takeaways:\n• Streamlined delivery via centralized webhooks\n• OpenAI-driven copy adjustment per platform\n• Structured Postgres schema logging for deep auditing\n\nWhat are your thoughts on automated distribution pipelines?`,
          hashtags: formattedTags(['technology', 'softwaredesign', 'efficiency', 'futureofwork']),
          recommendedTime: scheduledTimeLabel !== 'Publish Immediately' ? scheduledTimeLabel : 'Monday at 8:30 AM (B2B Prime-Time)',
          engagementScore: '95%'
        },
        TikTok: {
          caption: `🔥 This automation changes EVERYTHING! Watch how we publish to 4 platforms with 1 click using AI 💥`,
          hashtags: formattedTags(['fyp', 'coding', 'automationtutorial', 'xyzbca']),
          recommendedTime: scheduledTimeLabel !== 'Publish Immediately' ? scheduledTimeLabel : 'Today at 9:00 PM (Prime Viral Window)',
          engagementScore: '98%'
        }
      };
    }

    setAiData(data);
    
    // Pick first selected platform as initial tab
    const initialTab = post.platforms.length > 0 ? post.platforms[0] : 'Instagram';
    setActiveTab(initialTab);
  }, [currentPost]);

  // Sync edits
  useEffect(() => {
    if (activeTab && aiData[activeTab]) {
      setEditCaption(aiData[activeTab].caption);
      setEditHashtags(aiData[activeTab].hashtags);
      setEditTime(aiData[activeTab].recommendedTime);
    }
  }, [activeTab, aiData]);

  const handleSaveEdit = () => {
    setAiData(prev => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        caption: editCaption,
        hashtags: editHashtags,
        recommendedTime: editTime
      }
    }));
    setIsEditing(false);
  };

  const handlePublish = (actionType) => {
    const targetPlatform = activeTab;
    const finalCaption = aiData[targetPlatform]?.caption;
    const finalHashtags = aiData[targetPlatform]?.hashtags;
    const finalTime = aiData[targetPlatform]?.recommendedTime;

    onPublishPost({
      postId: post.postId,
      title: post.caption.substring(0, 30) + '...',
      platform: targetPlatform,
      caption: finalCaption,
      hashtags: finalHashtags,
      time: finalTime,
      action: actionType, // 'Approve' or 'Send to n8n'
      fileType: post.fileType,
      fileUrl: post.fileUrl,
      genMode: post.genMode
    });

    navigate('/dashboard/logs');
  };

  if (!activeTab || !aiData[activeTab]) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <div className="animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const currentTabInfo = aiData[activeTab];

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <Sparkles className="w-7 h-7 text-brand-400" />
            <span>AI Review Room</span>
          </h2>
          <p className="text-slate-400 mt-1">Review, refine, and deploy platform-tailored copy variations.</p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => handlePublish('Approve')}
            className="px-5 py-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-350 hover:text-white rounded-xl text-sm font-semibold transition-all flex items-center space-x-2"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>Approve Local Only</span>
          </button>
          
          <button
            onClick={() => handlePublish('n8n_webhook_trigger')}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-brand-600/10 hover:shadow-brand-500/20 transition-all flex items-center space-x-2"
          >
            <Send className="w-4 h-4" />
            <span>Send to Automation (n8n)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Controls & Editing */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Platform Tab Selection */}
          <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-2xl flex space-x-2">
            {post.platforms.map((plat) => {
              const isActive = activeTab === plat;
              let Icon = Instagram;
              if (plat === 'TikTok') Icon = Video;
              if (plat === 'Twitter/X') Icon = Twitter;
              if (plat === 'LinkedIn') Icon = Linkedin;

              return (
                <button
                  key={plat}
                  onClick={() => { setActiveTab(plat); setIsEditing(false); }}
                  className={`flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive 
                      ? 'bg-brand-600 text-white shadow-md' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{plat}</span>
                </button>
              );
            })}
          </div>

          {/* AI Settings Info Display */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white">Post Scheduling & Analysis</h3>
              <div className="bg-emerald-500/10 text-emerald-400 text-xs font-semibold px-2.5 py-1 rounded-full border border-emerald-500/20 flex items-center space-x-1">
                <span>Post Type:</span>
                <span className="font-bold uppercase">{post.genMode === 'manual' ? 'Manual' : 'AI Enhanced'}</span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider block mb-1">
                  Scheduled Posting Time
                </label>
                <div className="flex items-center space-x-3 bg-slate-950 border border-slate-800 px-4 py-3 rounded-xl">
                  <Clock className="w-5 h-5 text-brand-400" />
                  {isEditing ? (
                    <input
                      type="text"
                      value={editTime}
                      onChange={(e) => setEditTime(e.target.value)}
                      className="bg-transparent border-none outline-none text-white text-sm w-full focus:ring-0"
                    />
                  ) : (
                    <span className="text-sm text-slate-350">{currentTabInfo.recommendedTime}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Content Editor */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <span>Active Caption Draft</span>
              </h3>
              
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-brand-400 hover:text-brand-300 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Draft</span>
                </button>
              ) : (
                <button
                  onClick={handleSaveEdit}
                  className="bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center space-x-1 transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-slate-500 font-semibold mb-1.5 block">Caption</label>
                  <textarea
                    rows="6"
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 text-sm font-medium resize-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-semibold mb-1.5 block">Hashtags</label>
                  <textarea
                    rows="2"
                    value={editHashtags}
                    onChange={(e) => setEditHashtags(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 text-sm font-medium resize-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl">
                  <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-line font-medium">
                    {currentTabInfo.caption}
                  </p>
                </div>
                {currentTabInfo.hashtags && (
                  <div className="flex items-start space-x-2 text-xs text-slate-500 bg-slate-950 border border-slate-850 p-3 rounded-xl">
                    <Hash className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                    <span className="font-semibold text-brand-300 select-all leading-relaxed">
                      {currentTabInfo.hashtags}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: Live Mobile Mockup */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-3 flex items-center space-x-1.5">
            <span>Visual Device Simulator</span>
          </div>
          
          {/* Phone Shell */}
          <div className="w-[320px] bg-slate-950 border-[6px] border-slate-800 rounded-[36px] shadow-2xl h-[560px] relative overflow-hidden flex flex-col justify-between select-none">
            
            {/* Top Speaker / Notch */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-4 bg-slate-800 rounded-full z-20 flex items-center justify-between px-4">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-950" />
              <div className="w-12 h-1 bg-slate-900 rounded-full" />
            </div>

            {/* Simulated Content Area depending on platform */}
            <div className="flex-1 overflow-y-auto pt-8 pb-4 text-slate-200">
              
              {/* Instagram Mockup */}
              {activeTab === 'Instagram' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-3 py-1">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-full bg-brand-500/20 text-brand-400 font-bold border border-brand-500/30 text-xs flex items-center justify-center uppercase">I</div>
                      <span className="text-xs font-semibold text-white">brand_marketing</span>
                    </div>
                    <span className="text-white font-bold tracking-widest text-[10px]">•••</span>
                  </div>
                  
                  {/* Photo container */}
                  <div className="w-full h-56 bg-slate-900 flex items-center justify-center border-y border-slate-850 relative overflow-hidden">
                    {post.fileUrl ? (
                      <img src={post.fileUrl} alt="Visual" className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-600">
                        <Instagram className="w-10 h-10 mb-2 text-brand-500/50" />
                        <span className="text-[10px] uppercase font-bold tracking-wider">Visual Asset</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="px-3 flex justify-between text-white text-xs">
                    <div className="flex space-x-3">
                      <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
                      <MessageCircle className="w-4 h-4" />
                      <Share2 className="w-4 h-4" />
                    </div>
                    <Bookmark className="w-4 h-4" />
                  </div>

                  {/* Caption block */}
                  <div className="px-3 space-y-1.5">
                    <p className="text-[10px] text-white font-bold">14,281 Likes</p>
                    <p className="text-[11px] leading-relaxed">
                      <span className="font-bold text-white mr-1.5">brand_marketing</span>
                      <span className="text-slate-350">{currentTabInfo.caption}</span>
                    </p>
                    {currentTabInfo.hashtags && (
                      <p className="text-[10px] text-brand-400 leading-normal">{currentTabInfo.hashtags}</p>
                    )}
                    <p className="text-[9px] text-slate-500 uppercase tracking-tight">4 Minutes Ago</p>
                  </div>
                </div>
              )}

              {/* Twitter/X Mockup */}
              {activeTab === 'Twitter/X' && (
                <div className="p-4 space-y-4">
                  <div className="flex space-x-3">
                    <div className="w-9 h-9 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-xs shrink-0">X</div>
                    <div>
                      <div className="flex items-center space-x-1">
                        <span className="text-xs font-bold text-white leading-none">AutoPublish</span>
                        <span className="text-[10px] text-slate-500 leading-none">@brand_marketing</span>
                      </div>
                      <p className="text-xs text-slate-200 mt-2.5 leading-relaxed whitespace-pre-line">
                        {currentTabInfo.caption}
                      </p>
                      {currentTabInfo.hashtags && (
                        <p className="text-xs text-brand-400 mt-2">{currentTabInfo.hashtags}</p>
                      )}
                    </div>
                  </div>

                  {post.fileUrl && (
                    <div className="w-full h-40 bg-slate-900 border border-slate-850 rounded-xl overflow-hidden mt-2">
                      <img src={post.fileUrl} alt="Visual" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="border-t border-slate-900 pt-3 text-[10px] text-slate-500 flex justify-between px-2">
                    <span>11:42 AM · Jul 1, 2026</span>
                    <span className="font-bold text-white">4.1K Views</span>
                  </div>

                  <div className="border-t border-y border-slate-900 py-2.5 flex justify-around text-slate-500 text-[10px]">
                    <div className="flex items-center space-x-1"><MessageCircle className="w-3.5 h-3.5" /> <span>12</span></div>
                    <div className="flex items-center space-x-1"><Heart className="w-3.5 h-3.5 text-red-500" /> <span>142</span></div>
                    <div className="flex items-center space-x-1"><Share2 className="w-3.5 h-3.5" /> <span>8</span></div>
                  </div>
                </div>
              )}

              {/* LinkedIn Mockup */}
              {activeTab === 'LinkedIn' && (
                <div className="space-y-3 bg-slate-900/40 min-h-full">
                  <div className="flex items-center justify-between p-3 bg-slate-900">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-blue-600 rounded-sm text-white font-bold flex items-center justify-center text-xs uppercase">L</div>
                      <div>
                        <h4 className="text-xs font-bold text-white">AutoPublish Admin</h4>
                        <p className="text-[9px] text-slate-500">10,240 Followers · Promoted</p>
                      </div>
                    </div>
                    <span className="text-white font-bold tracking-widest text-[10px]">+ Follow</span>
                  </div>

                  <div className="px-3 text-xs leading-relaxed text-slate-200 whitespace-pre-line">
                    {currentTabInfo.caption}
                  </div>

                  {currentTabInfo.hashtags && (
                    <div className="px-3 text-[11px] text-brand-400 font-semibold">
                      {currentTabInfo.hashtags}
                    </div>
                  )}

                  {post.fileUrl && (
                    <div className="w-full h-44 bg-slate-900 flex items-center justify-center border-y border-slate-850 overflow-hidden">
                      <img src={post.fileUrl} alt="Visual" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="px-3 py-2 bg-slate-900 border-t border-slate-850 flex justify-between text-[10px] text-slate-400">
                    <span className="flex items-center"><Heart className="w-3 h-3 text-blue-500 mr-1 fill-blue-500" /> 84 Likes</span>
                    <span>12 Comments · 3 Shares</span>
                  </div>
                </div>
              )}

              {/* TikTok Mockup */}
              {activeTab === 'TikTok' && (
                <div className="h-full relative bg-slate-900 flex flex-col justify-end">
                  
                  {/* Visual Background */}
                  {post.fileUrl ? (
                    <img src={post.fileUrl} alt="Visual" className="absolute inset-0 w-full h-full object-cover opacity-60" />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-800">
                      <Video className="w-16 h-16 opacity-30 text-brand-500" />
                      <span className="text-[10px] font-extrabold uppercase tracking-widest opacity-35">Short Form Video</span>
                    </div>
                  )}

                  {/* Gradient bottom overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent pointer-events-none" />

                  {/* Right side floating interactions */}
                  <div className="absolute right-3 bottom-24 flex flex-col items-center space-y-4 text-white z-10">
                    <div className="flex flex-col items-center">
                      <div className="w-9 h-9 rounded-full bg-slate-850 border border-slate-800 text-white font-extrabold flex items-center justify-center text-xs">T</div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-9 h-9 rounded-full bg-slate-950/70 backdrop-blur-md flex items-center justify-center"><Heart className="w-4 h-4 text-rose-500 fill-rose-500" /></div>
                      <span className="text-[9px] font-bold mt-1">112.4K</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-9 h-9 rounded-full bg-slate-950/70 backdrop-blur-md flex items-center justify-center"><MessageCircle className="w-4 h-4" /></div>
                      <span className="text-[9px] font-bold mt-1">456</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-9 h-9 rounded-full bg-slate-950/70 backdrop-blur-md flex items-center justify-center"><Share2 className="w-4 h-4" /></div>
                      <span className="text-[9px] font-bold mt-1">2.4K</span>
                    </div>
                  </div>

                  {/* Content over background */}
                  <div className="p-4 space-y-2 z-10 relative text-white bg-gradient-to-t from-slate-950 to-transparent">
                    <h5 className="font-bold text-xs">@brand_marketing</h5>
                    <p className="text-[11px] leading-relaxed text-slate-200">
                      {currentTabInfo.caption}
                    </p>
                    {currentTabInfo.hashtags && (
                      <p className="text-[10px] text-brand-300 font-bold leading-normal">{currentTabInfo.hashtags}</p>
                    )}
                    <div className="flex items-center space-x-1.5 text-[9px] text-slate-400">
                      <Clock className="w-3 h-3 text-brand-400 animate-spin" />
                      <span>Original Audio - AutoPublish System</span>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
