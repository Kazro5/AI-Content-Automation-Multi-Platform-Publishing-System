import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Edit2,
  Check,
  Send,
  Hash,
  Instagram,
  Twitter,
  Linkedin,
  Video,
  Clock,
  Heart,
  MessageCircle,
  Bookmark,
  Share2
} from 'lucide-react';
import { buildDrafts, composeCaption, formatSchedule } from '../lib/post';

export default function PreviewScreen({ currentPost: post, onPublishPost }) {
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState(() => (post ? buildDrafts(post) : {}));
  const [activeTab, setActiveTab] = useState(() => post?.platforms[0] ?? '');
  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [editHashtags, setEditHashtags] = useState('');

  if (!post || !drafts[activeTab]) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] text-slate-400 text-sm space-y-3">
        <p>There is no post to review yet.</p>
        <Link to="/dashboard/upload" className="text-brand-400 hover:text-brand-300 font-semibold">
          Create one on the Upload page
        </Link>
      </div>
    );
  }

  const handleStartEdit = () => {
    setEditCaption(drafts[activeTab].caption);
    setEditHashtags(drafts[activeTab].hashtags);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    setDrafts((prev) => ({
      ...prev,
      [activeTab]: { ...prev[activeTab], caption: editCaption, hashtags: editHashtags }
    }));
    setIsEditing(false);
  };

  const handlePublish = () => {
    // Include text still open in the editor, so it is not silently dropped.
    const draft = isEditing ? { caption: editCaption, hashtags: editHashtags } : drafts[activeTab];

    onPublishPost({
      postId: post.postId,
      platform: activeTab,
      caption: composeCaption(draft.caption, draft.hashtags),
      scheduleAt: post.scheduleAt
    });

    navigate('/dashboard/logs');
  };

  const currentTabInfo = drafts[activeTab];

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
            onClick={handlePublish}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-brand-600/10 hover:shadow-brand-500/20 transition-all flex items-center space-x-2"
          >
            <Send className="w-4 h-4" />
            <span>{post.scheduleAt ? 'Schedule via Automation' : 'Send to Automation (n8n)'}</span>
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

          {post.genMode === 'ai' && !currentTabInfo.aiGenerated && (
            <div className="p-4 bg-amber-950/30 border border-amber-800/50 text-amber-200 text-sm rounded-xl">
              No generated caption is available for {activeTab}, so your original text is shown.
            </div>
          )}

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
                  <span className="text-sm text-slate-350">{formatSchedule(post.scheduleAt)}</span>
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
                  onClick={handleStartEdit}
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
                    <p className="text-[11px] leading-relaxed">
                      <span className="font-bold text-white mr-1.5">brand_marketing</span>
                      <span className="text-slate-350">{currentTabInfo.caption}</span>
                    </p>
                    {currentTabInfo.hashtags && (
                      <p className="text-[10px] text-brand-400 leading-normal">{currentTabInfo.hashtags}</p>
                    )}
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

                  <div className="border-t border-y border-slate-900 py-2.5 flex justify-around text-slate-500">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <Heart className="w-3.5 h-3.5" />
                    <Share2 className="w-3.5 h-3.5" />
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
                        <p className="text-[9px] text-slate-500">Preview</p>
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
                    <span className="flex items-center"><Heart className="w-3 h-3 mr-1" /> Like</span>
                    <span>Comment · Share</span>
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
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-9 h-9 rounded-full bg-slate-950/70 backdrop-blur-md flex items-center justify-center"><MessageCircle className="w-4 h-4" /></div>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-9 h-9 rounded-full bg-slate-950/70 backdrop-blur-md flex items-center justify-center"><Share2 className="w-4 h-4" /></div>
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
