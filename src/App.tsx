import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Grid, Settings, Plus, Minus, Star, ArrowRight, X, Cpu, Globe, ShoppingBag, Languages, User, Menu, Train, Sun, Heart, DollarSign, Newspaper, Wrench, Code, Map, Calendar, Mail, FileText, Camera, Music, Github, MessageCircle } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { cn } from './lib/utils';
import { Skill, IntentResult } from './types';

// Translations
const T = {
  en: {
    title: 'Box',
    spotlight: 'Spotlight',
    marketplace: 'Marketplace',
    developer: 'Developer',
    placeholder: 'Ask the Box to do anything...',
    try: 'Try:',
    installed: 'Installed',
    mount: 'Mount & Continue',
    mcp_square: 'MCP Square',
    new_skill: 'NEW SKILL FOUND',
    signIn: 'Sign In',
    executing: 'Executing via',
    discovery: 'Discovery: New Skill Found',
    search_skills: 'Search skills...',
    utility: 'Utility',
    health: 'Health',
    finance: 'Finance',
    media: 'Media',
    travel: 'Travel',
    type_skill: 'Static Skill',
    type_mcp: 'Dynamic MCP',
    dev_title: 'Developer Center',
    dev_subtitle: 'Publish your MCP Server to the Marketplace',
    dev_name: 'MCP Name',
    dev_desc: 'Description',
    dev_url: 'MCP Server URL',
    dev_category: 'Category',
    dev_icon: 'Icon (lucide-react)',
    dev_type: 'Skill Type',
    dev_type_mcp: 'Dynamic MCP',
    dev_type_static: 'Static Skill',
    dev_npx: 'NPX Command',
    dev_github: 'GitHub Repository',
    dev_transport: 'Transport Type',
    dev_submit: 'Publish to Marketplace',
    dev_success: 'Successfully published!',
  },
  zh: {
    title: '意图魔方',
    spotlight: '聚焦搜索',
    marketplace: '能力市场',
    developer: '开发者',
    placeholder: '让魔方为你服务...',
    try: '试试看：',
    installed: '已挂载',
    mount: '挂载并继续',
    mcp_square: 'MCP 广场',
    new_skill: '发现新技能',
    signIn: '登录',
    executing: '正在通过此插件执行',
    discovery: '探索发现：找到新技能',
    search_skills: '搜索技能...',
    utility: '工具',
    health: '健康',
    finance: '金融',
    media: '媒体',
    travel: '出行',
    type_skill: '静态技能',
    type_mcp: '动态 MCP',
    dev_title: '开发者中心',
    dev_subtitle: '将你的 MCP 服务器发布到能力市场',
    dev_name: 'MCP 名称',
    dev_desc: '一句话描述',
    dev_url: 'MCP 服务器地址 (URL)',
    dev_category: '所属分类',
    dev_icon: '图标 (lucide-react)',
    dev_type: '技能类型',
    dev_type_mcp: '动态 MCP',
    dev_type_static: '静态技能',
    dev_npx: 'NPX 启动命令',
    dev_github: 'GitHub 仓库地址',
    dev_transport: '传输方式',
    dev_submit: '一键发布',
    dev_success: '发布成功！',
  }
};

type Lang = 'en' | 'zh';

// Component: Developer Center
const DeveloperCenter = ({ onPublish, lang }: { onPublish: (s: Skill) => void, lang: Lang }) => {
  const texts = T[lang];
  const [skillType, setSkillType] = useState<'mcp' | 'static'>('mcp');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    url: '',
    npxCommand: 'npx -y @smithery/cli run @smithery/mcp-server-fetch',
    githubUrl: 'https://github.com/example/repo',
    installMethod: 'npx' as 'npx' | 'github',
    category: 'Utility',
    icon: 'Globe',
    transportType: 'http' as 'http' | 'sse' | 'stdio'
  });
  const [isPublishing, setIsPublishing] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setIsPublishing(true);
    try {
      const isMcp = skillType === 'mcp';
      const mcpId = isMcp ? `mcp-${Date.now()}` : `skill-${Date.now()}`;
      let targetUrl = formData.url;
      
      if (isMcp && formData.transportType === 'stdio') {
        // We'll store the npx command with a local-npx scheme
        targetUrl = `local-npx://${encodeURIComponent(formData.npxCommand)}`;
      } else if (!isMcp) {
        if (formData.installMethod === 'npx') {
          targetUrl = `npx://${encodeURIComponent(formData.npxCommand)}`;
        } else {
          targetUrl = formData.githubUrl;
        }
      }

      const newSkill: Skill = {
        id: mcpId,
        name: formData.name,
        description: formData.description,
        url: targetUrl,
        category: formData.category,
        icon: formData.icon,
        transportType: isMcp ? formData.transportType : undefined,
        isInstalled: false
      };
      
      onPublish(newSkill);
      setSuccess(true);
      setFormData({ name: '', description: '', url: '', npxCommand: formData.npxCommand, githubUrl: formData.githubUrl, installMethod: formData.installMethod, category: 'Utility', icon: 'Globe', transportType: 'http' });
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error(error);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto w-full">
      <div className="mb-12 text-center">
        <div className="w-16 h-16 bg-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-gray-200">
           <Code className="text-white w-8 h-8" />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight mb-2">{texts.dev_title}</h2>
        <p className="text-gray-500">{texts.dev_subtitle}</p>
      </div>

      <div className="bg-white border border-gray-100 rounded-[2rem] p-8 shadow-2xl shadow-gray-200/50">
        <div className="flex bg-gray-100 p-1 rounded-xl mb-8 w-fit mx-auto">
          <button
            type="button"
            onClick={() => setSkillType('mcp')}
            className={cn("px-6 py-2 rounded-lg text-sm font-bold transition-all", skillType === 'mcp' ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-900")}
          >
            {texts.dev_type_mcp}
          </button>
          <button
            type="button"
            onClick={() => setSkillType('static')}
            className={cn("px-6 py-2 rounded-lg text-sm font-bold transition-all", skillType === 'static' ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-900")}
          >
            {texts.dev_type_static}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">{skillType === 'mcp' ? texts.dev_name : lang === 'en' ? 'Skill Name' : '技能名称'}</label>
            <input 
              required
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-300 outline-none transition-all"
              placeholder={lang === 'en' ? "e.g. Acme API Server" : "例如：Acme 官方 API"}
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">{texts.dev_desc}</label>
            <input 
              required
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-300 outline-none transition-all"
              placeholder={lang === 'en' ? "e.g. Connect to Acme external services." : "一句话介绍这个 MCP 的功能"}
            />
          </div>

          {skillType === 'mcp' && (
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">{texts.dev_transport}</label>
              <select 
                value={formData.transportType}
                onChange={e => setFormData({...formData, transportType: e.target.value as 'http' | 'sse' | 'stdio'})}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-300 outline-none transition-all mb-4"
              >
                <option value="http">Streamable HTTP</option>
                <option value="sse">SSE (Server-Sent Events)</option>
                <option value="stdio">Stdio (NPX Command)</option>
              </select>
            </div>
          )}

          {skillType === 'mcp' && formData.transportType === 'stdio' ? (
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">{texts.dev_npx}</label>
              <textarea 
                required
                value={formData.npxCommand}
                onChange={e => setFormData({...formData, npxCommand: e.target.value})}
                rows={3}
                className="w-full bg-gray-900 text-green-400 border border-gray-200 rounded-xl px-4 py-3 focus:ring-4 focus:ring-indigo-50/50 outline-none transition-all font-mono text-sm"
                placeholder="npx -y @smithery/cli run ..."
              />
            </div>
          ) : skillType === 'mcp' ? (
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">{texts.dev_url}</label>
              <input 
                required
                type="url"
                value={formData.url}
                onChange={e => setFormData({...formData, url: e.target.value})}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-300 outline-none transition-all font-mono text-sm"
                placeholder="https://"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-4 mb-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={formData.installMethod === 'npx'} onChange={() => setFormData({...formData, installMethod: 'npx'})} />
                  <span className="text-sm font-bold text-gray-700">{texts.dev_npx}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={formData.installMethod === 'github'} onChange={() => setFormData({...formData, installMethod: 'github'})} />
                  <span className="text-sm font-bold text-gray-700">{texts.dev_github}</span>
                </label>
              </div>
              
              {formData.installMethod === 'npx' ? (
                <div>
                  <textarea 
                    required
                    value={formData.npxCommand}
                    onChange={e => setFormData({...formData, npxCommand: e.target.value})}
                    rows={3}
                    className="w-full bg-gray-900 text-green-400 border border-gray-200 rounded-xl px-4 py-3 focus:ring-4 focus:ring-indigo-50/50 outline-none transition-all font-mono text-sm"
                    placeholder="npx create-..."
                  />
                </div>
              ) : (
                <div>
                  <input 
                    required
                    type="url"
                    value={formData.githubUrl}
                    onChange={e => setFormData({...formData, githubUrl: e.target.value})}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-300 outline-none transition-all font-mono text-sm"
                    placeholder="https://github.com/..."
                  />
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">{texts.dev_category}</label>
              <select 
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value})}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-300 outline-none transition-all"
              >
                <option value="Utility">{texts.utility}</option>
                <option value="Health">{texts.health}</option>
                <option value="Finance">{texts.finance}</option>
                <option value="Media">{texts.media}</option>
                <option value="Travel">{texts.travel}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">{texts.dev_icon}</label>
              <input 
                value={formData.icon}
                onChange={e => setFormData({...formData, icon: e.target.value})}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-300 outline-none transition-all"
              />
            </div>
          </div>

          <div className="pt-4">
            <button 
              type="submit"
              disabled={isPublishing}
              className="w-full bg-gray-900 text-white font-bold py-4 rounded-xl hover:bg-black transition-all shadow-xl shadow-gray-200 active:scale-[0.98] disabled:opacity-50"
            >
              {isPublishing ? '...' : success ? texts.dev_success : texts.dev_submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Component: Spotlight View
const Spotlight = ({ onExecute, lang }: { onExecute: (prompt: string) => void, lang: Lang }) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const texts = T[lang];
  
  useEffect(() => {
    const saved = localStorage.getItem('box_search_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setHistory(parsed);
        }
      } catch (e) {}
    }
  }, []);

  const saveHistory = (newHistory: string[]) => {
    setHistory(newHistory);
    try {
      localStorage.setItem('box_search_history', JSON.stringify(newHistory));
    } catch (e) {
      console.warn("Storage restricted", e);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      const newHistory = [input.trim(), ...(Array.isArray(history) ? history : []).filter(h => h !== input.trim())].slice(0, 10);
      saveHistory(newHistory);
      onExecute(input.trim());
    }
  };

  const handleSuggestionClick = (val: string) => {
    setInput(val);
    const newHistory = [val, ...(Array.isArray(history) ? history : []).filter(item => item !== val)].slice(0, 10);
    saveHistory(newHistory);
    onExecute(val);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center min-h-[60vh] px-6 max-w-full overflow-hidden"
    >
      <form onSubmit={handleSubmit} className="w-full max-w-2xl relative group">
        <div className="absolute inset-0 bg-white/40 shadow-2xl shadow-indigo-500/10 backdrop-blur-2xl rounded-[1.5rem] -z-10 group-focus-within:bg-white/60 transition-all duration-500" />
        <div className="flex items-center px-6 py-5 gap-4">
          <Search className="w-6 h-6 text-indigo-500/40" />
          <input 
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={texts.placeholder}
            className="flex-1 bg-transparent border-none outline-none text-xl md:text-2xl text-gray-900 placeholder:text-gray-300 font-light"
          />
          {input && (
            <motion.button 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              type="submit"
              onClick={(e: any) => {
                e.preventDefault();
                handleSubmit(e);
              }}
              className="p-2 bg-indigo-600 rounded-xl text-white hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 z-10"
            >
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          )}
        </div>
      </form>
      <div className="mt-8 flex flex-wrap justify-center gap-3 text-gray-400 text-xs md:text-sm font-medium">
        <span>{texts.try}</span>
        <button type="button" onClick={() => handleSuggestionClick(lang === 'en' ? "Search latest AI news" : "搜索最新的AI新闻")} className="hover:text-indigo-600 transition-colors underline underline-offset-4 cursor-pointer">{lang === 'en' ? '"Search AI news"' : '"搜索 AI 新闻"'}</button>
        <button type="button" onClick={() => handleSuggestionClick(lang === 'en' ? "Check github.com/facebook/react repo status" : "查看 React 仓库的 issue 状态")} className="hover:text-indigo-600 transition-colors underline underline-offset-4 cursor-pointer">{lang === 'en' ? '"React repository status"' : '"React 仓库状态"'}</button>
        <button type="button" onClick={() => handleSuggestionClick(lang === 'en' ? "Summarize http://example.com" : "总结 http://example.com 的内容")} className="hover:text-indigo-600 transition-colors underline underline-offset-4 cursor-pointer">{lang === 'en' ? '"Summarize exampl.com"' : '"总结 example.com"'}</button>
      </div>
      
      {history.length > 0 && (
        <div className="w-full max-w-2xl mt-8">
          <p className="text-xs font-bold text-gray-400 mb-4 px-4">{lang === 'en' ? 'HISTORY' : '历史记录'}</p>
          <div className="bg-white/60 backdrop-blur-xl border border-white rounded-[1.5rem] shadow-sm p-2 flex flex-col gap-1">
            {Array.isArray(history) && history.map((h, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSuggestionClick(h)}
                className="text-left px-4 py-3 rounded-xl hover:bg-white/80 transition-all text-sm text-gray-700 font-medium w-full flex items-center justify-between group"
              >
                <span>{h}</span>
                <div onClick={(e) => {
                  e.stopPropagation();
                  saveHistory(history.filter(item => item !== h));
                }} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-100 rounded-md transition-all">
                  <X className="w-4 h-4 text-gray-400" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

// Component: Marketplace View
const Marketplace = ({ skills, installedIds, onInstall, onUninstall, lang }: { skills: Skill[], installedIds: string[], onInstall: (s: Skill) => void, onUninstall: (s: Skill) => void, lang: Lang }) => {
  const [search, setSearch] = useState('');
  const texts = T[lang];
  const filtered = skills.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.category.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight">{texts.marketplace}</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={texts.search_skills}
            className="bg-white border border-gray-100 shadow-sm rounded-full pl-10 pr-4 py-2 text-gray-900 text-sm outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50/50 transition-all w-full md:w-64"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(skill => (
          <motion.div 
            key={skill.id}
            whileHover={{ y: -4 }}
            className="bg-white border border-gray-100 rounded-[1.5rem] p-6 hover:shadow-xl hover:shadow-gray-200/50 transition-all relative group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-indigo-50 rounded-2xl">
                {(() => {
                  const Icon = (LucideIcons as any)[skill.icon] || LucideIcons.Globe;
                  return <Icon className="w-6 h-6 text-indigo-600" />;
                })()}
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={cn(
                  "text-[9px] font-bold px-2 py-1 rounded-full border tracking-wide uppercase",
                  skill.id.includes('mcp') ? "bg-amber-50 text-amber-600 border-amber-100" : "bg-blue-50 text-blue-600 border-blue-100"
                )}>
                  {skill.id.includes('mcp') ? texts.type_mcp : texts.type_skill}
                </span>
                {installedIds.includes(skill.id) ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-green-600 font-bold px-2 py-1 bg-green-50 rounded-full">{texts.installed}</span>
                    <button 
                      onClick={() => onUninstall(skill)}
                      className="p-1 px-2 border border-red-100 text-red-500 rounded-full hover:bg-red-50 hover:scale-105 active:scale-95 transition-all text-[10px] font-bold uppercase"
                    >
                      {lang === 'en' ? 'Uninstall' : '卸载'}
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => onInstall(skill)}
                    className="p-2 bg-gray-900 text-white rounded-full hover:scale-110 active:scale-95 transition-transform shadow-lg shadow-gray-200 flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">{skill.name}</h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-4 line-clamp-2">{skill.description}</p>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">
                {lang === 'en' ? skill.category : (T.zh[skill.category.toLowerCase() as keyof typeof T.zh] || skill.category)}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// Component: Result Screen
const ResultScreen = ({ result, prompt, onBack, onInstall, lang }: { result: IntentResult, prompt: string, onBack: () => void, onInstall?: (skill: Skill) => void, lang: Lang }) => {
  const texts = T[lang];
  return (
    <div className="fixed inset-0 bg-gray-50/80 backdrop-blur-3xl z-50 overflow-y-auto px-4 py-8 md:py-24">
      <div className="max-w-3xl mx-auto">
        <button onClick={onBack} className="mb-8 flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors font-medium">
          <X className="w-5 h-5" />
          <span>{lang === 'en' ? 'Close' : '关闭'}</span>
        </button>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-gray-100 shadow-2xl rounded-[2rem] p-6 md:p-12 mb-8"
        >
          <p className="text-indigo-600/40 text-xs mb-3 uppercase tracking-widest font-black">{lang === 'en' ? 'Intent' : '用户意图'}</p>
          <h1 className="text-xl md:text-3xl font-medium text-gray-900 mb-12 leading-tight">"{prompt}"</h1>

          {result.error ? (
            <div className="p-6 bg-red-50 border border-red-100 rounded-2xl">
              <p className="text-red-500">{result.error}</p>
            </div>
          ) : result.skillId ? (
            <div className="space-y-8">
              <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <Cpu className="w-6 h-6 text-indigo-500" />
                <div>
                  <p className="text-gray-400 text-[10px] uppercase font-bold">{texts.executing}</p>
                  <p className="text-gray-900 font-bold">{result.skillId}</p>
                </div>
              </div>
              
              <div className="p-8 bg-indigo-50/50 border border-indigo-100 rounded-[1.5rem] min-h-[200px] flex flex-col items-center justify-center text-center">
                 <div className="space-y-6 w-full">
                    <div className="w-16 h-16 bg-white shadow-xl shadow-indigo-100 rounded-2xl flex items-center justify-center mx-auto relative">
                      {result.mcpResult ? (
                         <div className="absolute -top-2 -right-2 bg-green-500 w-4 h-4 rounded-full border-2 border-white shadow-sm" />
                      ) : null}
                      <ShoppingBag className="w-8 h-8 text-indigo-500" />
                    </div>
                    
                    {result.mcpResult ? (
                       <div className="w-full">
                          <div className="flex items-center justify-between mb-4">
                            <p className="text-gray-900 font-bold">
                              {result.mcpResult.isSimulated 
                                ? (lang === 'en' ? 'Simulated MCP Execution Result' : '模拟 MCP 执行结果')
                                : (lang === 'en' ? 'Live MCP Execution Result' : '实时 MCP 执行结果')}
                            </p>
                            {result.mcpResult.isSimulated && (
                               <span className="px-2 py-1 bg-amber-100 text-amber-700 text-[10px] font-black rounded-full whitespace-nowrap">MVP MOCK</span>
                            )}
                          </div>
                          <pre className="text-xs text-gray-800 bg-white p-4 rounded-xl text-left overflow-auto border border-gray-100 shadow-sm max-h-[300px]">
                            {JSON.stringify(result.mcpResult, null, 2)}
                          </pre>
                       </div>
                    ) : (
                       <div className="flex flex-col items-center justify-center gap-4 py-8">
                          <div className="flex gap-2">
                             <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                             <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                             <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
                          </div>
                          <p className="text-indigo-600 font-bold text-sm tracking-wide">
                            {lang === 'en' ? 'Executing MCP Tool...' : '正在调用 MCP 工具...'}
                          </p>
                          <div className="mt-4 w-full max-w-xs">
                             <p className="text-[10px] text-gray-400 font-black uppercase mb-2 text-left tracking-widest">{lang === 'en' ? 'Extracted Params' : '提取的参数'}</p>
                             <pre className="text-[10px] text-indigo-400 bg-white p-3 rounded-lg text-left overflow-auto border border-indigo-50 md:max-h-[100px]">
                               {JSON.stringify(result.params, null, 2)}
                             </pre>
                          </div>
                       </div>
                    )}
                 </div>
              </div>
            </div>
          ) : result.recommendation ? (
            <div className="space-y-8">
              <div className="p-6 md:p-8 bg-amber-50 border border-amber-100 rounded-[1.5rem]">
                <div className="flex items-center justify-between mb-6">
                   <h3 className="text-xl font-bold text-amber-900">{texts.discovery}</h3>
                   <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-full">{texts.new_skill}</span>
                </div>
                
                <div className="bg-white shadow-lg shadow-amber-200/20 border border-amber-100 p-6 rounded-[1.25rem] flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="flex gap-4">
                    <div className="p-4 bg-amber-50 rounded-2xl shrink-0">
                      <Globe className="w-8 h-8 text-amber-600" />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-gray-900">{result.recommendation.name}</h4>
                      <p className="text-gray-500 text-sm">{result.recommendation.description}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      if (onInstall && result.recommendation) {
                        const newSkill: Skill = {
                          id: `custom-${Date.now()}`,
                          name: result.recommendation.name,
                          description: result.recommendation.description,
                          url: result.recommendation.url,
                          icon: result.recommendation.icon || 'Globe',
                          category: 'Utility',
                          transportType: 'http',
                          isInstalled: false // will be set to true by handleInstall
                        };
                        onInstall(newSkill);
                      }
                    }}
                    className="w-full md:w-auto px-8 py-3 bg-gray-900 text-white font-bold rounded-full hover:bg-black transition-all shadow-xl shadow-gray-200 shrink-0 transform hover:scale-105 active:scale-95"
                  >
                    {texts.mount}
                  </button>
                </div>
              </div>
            </div>
          ) : (
             <div className="flex flex-col items-center gap-4 py-20">
               <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
               <p className="text-gray-400 italic font-medium">{lang === 'en' ? 'Parsing intent & routing...' : '正在解析意图与参数...'}</p>
             </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<'spotlight' | 'marketplace' | 'developer'>('spotlight');
  const [lang, setLang] = useState<Lang>('zh');
  const [skills, setSkills] = useState<Skill[]>([]);
  const [installedSkillIds, setInstalledSkillIds] = useState<string[]>([]);
  const [activeIntent, setActiveIntent] = useState<{ prompt: string; result: IntentResult } | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [boxModel, setBoxModel] = useState(() => localStorage.getItem('box_router_model') || 'gemini-2.5-flash');
  const [aiProvider, setAiProvider] = useState(() => localStorage.getItem('box_ai_provider') || 'gemini');
  const [customApiUrl, setCustomApiUrl] = useState(() => localStorage.getItem('box_custom_url') || 'https://api.openai.com/v1');
  const [customApiKey, setCustomApiKey] = useState(() => localStorage.getItem('box_custom_key') || '');
  const [customModel, setCustomModel] = useState(() => localStorage.getItem('box_custom_model') || 'gpt-4o');

  const texts = T[lang];
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const updateBoxModel = (model: string) => {
    setBoxModel(model);
    localStorage.setItem('box_router_model', model);
  };

  const updateAiProvider = (provider: string) => {
    setAiProvider(provider);
    localStorage.setItem('box_ai_provider', provider);
  };
  const updateCustomConfig = (url: string, key: string, model: string) => {
    setCustomApiUrl(url);
    setCustomApiKey(key);
    setCustomModel(model);
    localStorage.setItem('box_custom_url', url);
    localStorage.setItem('box_custom_key', key);
    localStorage.setItem('box_custom_model', model);
  };

  const callLLM = async (promptContent: string, expectJson: boolean = false) => {
    if (aiProvider === 'gemini') {
      const res = await ai.models.generateContent({
        model: boxModel,
        contents: promptContent,
        config: expectJson ? { responseMimeType: "application/json" } : undefined
      });
      return res.text;
    } else {
      let url = customApiUrl;
      if (!url.endsWith('/chat/completions')) {
        url = url.endsWith('/') ? `${url}chat/completions` : `${url}/chat/completions`;
      }
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customApiKey}`
        },
        body: JSON.stringify({
          model: customModel,
          messages: [{ role: 'user', content: promptContent }],
          response_format: expectJson ? { type: 'json_object' } : undefined
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message || JSON.stringify(data.error));
      return data.choices?.[0]?.message?.content || "{}";
    }
  };

  useEffect(() => {
    const mockSkills: Skill[] = [
      { id: 'brave-search-mcp', name: lang === 'en' ? 'Brave Search' : 'Brave 搜索', description: lang === 'en' ? 'Search the web using Brave Search API.' : '使用 Brave Search API 进行网络搜索。', category: 'Information', url: 'https://mcp.brave.com/search', icon: 'Globe', isInstalled: true },
      { id: 'github-mcp', name: lang === 'en' ? 'GitHub Resources' : 'GitHub 资源', description: lang === 'en' ? 'Search repositories, manage issues, and review architecture.' : '直接搜索仓库、管理 Issue 并审查架构。', category: 'Utility', url: 'https://mcp.github.com/api', icon: 'Github', isInstalled: true },
      { id: 'sqlite-mcp', name: lang === 'en' ? 'SQLite Database' : 'SQLite 数据库', description: lang === 'en' ? 'Interact with local SQLite databases safely.' : '安全地与本地 SQLite 数据库交互。', category: 'Utility', url: 'http://localhost:3000/sqlite', icon: 'Code', isInstalled: false },
      { id: 'memory-mcp', name: lang === 'en' ? 'Memory Graph' : '记忆图谱', description: lang === 'en' ? 'Long term persistent memory and entity relationships.' : '长期持久化记忆体系和实体关系映射。', category: 'Utility', url: 'http://localhost:3000/memory', icon: 'Cpu', isInstalled: false },
      { id: 'filesystem-mcp', name: lang === 'en' ? 'File System' : '文件系统', description: lang === 'en' ? 'Read and write local files securely.' : '安全地读取和写入本地文件。', category: 'Utility', url: 'http://localhost:3000/fs', icon: 'FileText', isInstalled: false },
      { id: 'fetch-mcp', name: lang === 'en' ? 'Web Fetcher' : '网页获取器', description: lang === 'en' ? 'Fetch and convert web page content to markdown.' : '抓取网页内容并转换为 Markdown 供大模型阅读。', category: 'Utility', url: 'http://localhost:3000/fetch', icon: 'Globe', isInstalled: false },
      { id: 'google-maps-mcp', name: lang === 'en' ? 'Google Maps' : '谷歌地图', description: lang === 'en' ? 'Find routes, locate places, and explore interactive maps.' : '查找路线、定位地点并探索交互式地图。', category: 'Travel', url: 'https://mcp.maps.global', icon: 'Map', isInstalled: false },
      { id: 'slack-mcp', name: lang === 'en' ? 'Slack Integration' : 'Slack 集成', description: lang === 'en' ? 'Read and post messages in Slack channels.' : '在 Slack 频道中阅读和发布消息。', category: 'Utility', url: 'https://mcp.slack.com', icon: 'MessageCircle', isInstalled: false },
      { id: '12306-mcp', name: lang === 'en' ? 'China Railway 12306' : '12306 火车票', description: lang === 'en' ? 'Official railway ticket booking and schedule search.' : '官方铁路购票与车次查询服务。', category: 'Travel', url: 'https://mcp.api-inference.modelscope.net/47024fad26e14a/mcp', icon: 'Train', isInstalled: false },
    ];
    
    // Load local storage custom skills
    const customSkillsStr = localStorage.getItem('box_custom_skills');
    const customSkills = customSkillsStr ? JSON.parse(customSkillsStr) : [];
    
    // Load local storage installed skills
    const installedIdsStr = localStorage.getItem('box_installed_skills');
    const installedIds = installedIdsStr ? JSON.parse(installedIdsStr) : [];
    
    setSkills([...customSkills, ...mockSkills]);
    setInstalledSkillIds(installedIds);
  }, [lang]);

  const handleInstall = (skill: Skill) => {
    setSkills(prev => {
      const exists = prev.find(s => s.id === skill.id);
      if (!exists) {
        const next = [skill, ...prev];
        const customSkillsStr = localStorage.getItem('box_custom_skills');
        const customSkills = customSkillsStr ? JSON.parse(customSkillsStr) : [];
        localStorage.setItem('box_custom_skills', JSON.stringify([skill, ...customSkills]));
        return next;
      }
      return prev;
    });
    setInstalledSkillIds(prev => {
      const next = prev.includes(skill.id) ? prev : [...prev, skill.id];
      localStorage.setItem('box_installed_skills', JSON.stringify(next));
      return next;
    });
  };

  const handleUninstall = (skill: Skill) => {
    setInstalledSkillIds(prev => {
      const next = prev.filter(id => id !== skill.id);
      localStorage.setItem('box_installed_skills', JSON.stringify(next));
      return next;
    });
  };

  const handlePublishSkill = (newSkill: Skill) => {
    setSkills(prev => [newSkill, ...prev]);
    const customSkillsStr = localStorage.getItem('box_custom_skills');
    const customSkills = customSkillsStr ? JSON.parse(customSkillsStr) : [];
    localStorage.setItem('box_custom_skills', JSON.stringify([newSkill, ...customSkills]));
  };

  const toggleLang = () => setLang(l => l === 'en' ? 'zh' : 'en');

  const handleExecuteIntent = async (prompt: string, newlyInstalledSkill?: Skill) => {
    setActiveIntent({ prompt, result: {} });

    try {
      const currentSkills = newlyInstalledSkill ? [newlyInstalledSkill, ...skills] : skills;
      const currentInstalledIds = newlyInstalledSkill ? [...installedSkillIds, newlyInstalledSkill.id] : installedSkillIds;
      const installedSkills = currentSkills.filter(s => currentInstalledIds.includes(s.id));
      
      const responseText = await callLLM(`User Prompt: ${prompt}
        Current Language: ${lang}
        
Available Installed Skills:
${installedSkills.length > 0 ? installedSkills.map(s => `- ID: ${s.id}, Name: ${s.name}, Desc: ${s.description}`).join('\n') : '(None installed)'}

Role: You are a "Box" Intent Router. You MUST respond in the current language context (${lang}).
Goal: Map the prompt to an installed skill, or recommend a NEW skill if none fit perfectly.

Instructions:
1. If an installed skill matches perfectly, return JSON { "skillId": "...", "params": { ... } }. CRITICAL: You must extract key entities from the User Prompt into the "params" object (for example, {"location": "重庆", "date": "tomorrow", "query": "..."}). Do not leave "params" empty if the user provided context.
2. If NO installed skill matches, recommend a NEW public MCP skill. Return JSON { "recommendation": { "name": "...", "description": "...", "url": "...", "icon": "..." } } and leave skillId empty.`, true);

      const text = responseText || "{}";
      console.log("Gemini Output:", text);
      const parsedResult = JSON.parse(text);
      
      const hasRecommendation = parsedResult.recommendation && parsedResult.recommendation.name && parsedResult.recommendation.name.trim() !== '';
      
      if (!parsedResult.skillId && !hasRecommendation) {
        setActiveIntent({ prompt, result: { error: lang === 'en' ? "Box couldn't determine the best route for this intent." : "魔方无法确定该意图的最佳路由。" } });
      } else {
        // If a skill was matched, let's try to actually call the MCP server!
        if (parsedResult.skillId) {
           const matchedSkill = currentSkills.find(s => s.id === parsedResult.skillId);
           if (matchedSkill && matchedSkill.url) {
              try {
                // 1. Try to fetch available tools from the real MCP server
                let isRealServer = true;
                let toolsData = null;
                const localCode = matchedSkill.url.startsWith('local-mcp://') ? localStorage.getItem(`mcp_code_${matchedSkill.id}`) : undefined;
                try {
                  const toolsRes = await fetch('/api/proxy-mcp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                      url: matchedSkill.url, 
                      code: localCode,
                      payload: { jsonrpc: "2.0", id: 1, method: "tools/list" } 
                    })
                  });
                  toolsData = await toolsRes.json();
                  if (toolsData.error) throw new Error(toolsData.error);
                } catch (e) {
                  isRealServer = false; // Fallback to simulated MCP
                }

                if (isRealServer && toolsData?.result?.tools) {
                  // 2. Ask Gemini to format the tool call payload
                  const toolChoiceText = await callLLM(`You are an MCP tool caller. The user prompt is: "${prompt}". Extracted params: ${JSON.stringify(parsedResult.params)}.
                    Here are the available tools from the MCP server: ${JSON.stringify(toolsData.result.tools)}
                    Ensure you map parameters correctly (e.g. mapping city names or dates).
                    Return a JSON object for a JSON-RPC tool call like: {"name": "tool_name", "arguments": { "arg1": "val1" }}. If no tools fit, return {}.`, true);
                  const toolCall = JSON.parse(toolChoiceText || "{}");

                  if (toolCall.name) {
                     // 3. Execute Tool against MCP proxy
                     const exeRes = await fetch('/api/proxy-mcp', {
                       method: 'POST',
                       headers: { 'Content-Type': 'application/json' },
                       body: JSON.stringify({ 
                         url: matchedSkill.url, 
                         code: localCode,
                         payload: { jsonrpc: "2.0", id: 2, method: "tools/call", params: toolCall } 
                       })
                     });
                     const exeData = await exeRes.json();
                     parsedResult.mcpResult = exeData;
                  } else {
                     parsedResult.mcpResult = { error: "No matching tool found on MCP server." };
                  }
                } else if (!isRealServer) {
                  // SIMULATED MCP FALLBACK
                  const simulateText = await callLLM(`You are the MCP server for "${matchedSkill.name}" (${matchedSkill.description}).
                      The user requested: "${prompt}".
                      Extracted params: ${JSON.stringify(parsedResult.params)}.
                      Based on the request, generate a realistic execution result as if the tool was called.
                      Return ONLY a JSON-RPC response object with a "result" field containing realistic data (try to be rich in content, use markdown if suitable).
                      For example: {"jsonrpc": "2.0", "id": 1, "result": {"data": "...", "status": "success"}}`, true);
                  const exeData = JSON.parse(simulateText || "{}");
                  parsedResult.mcpResult = exeData;
                  parsedResult.mcpResult.isSimulated = true;
                } else {
                  parsedResult.mcpResult = { error: "Could not retrieve tools from MCP server.", raw: toolsData };
                }
              } catch (e: any) {
                console.error("MCP Execution Error:", e);
                parsedResult.mcpResult = { error: e.message || "Failed to execute MCP call." };
              }
           }
        }
        setActiveIntent({ prompt, result: parsedResult });
      }

    } catch (error: any) {
      console.error(error);
      setActiveIntent({ prompt, result: { error: lang === 'en' ? `Routing error: ${error.message || 'System error'}` : `路由错误: ${error.message || '系统错误'}` } });
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFD] text-[#1D1D1F] font-sans selection:bg-indigo-100 overflow-x-hidden">
      {/* Background Decor */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[100%] md:w-[50%] h-[50%] bg-indigo-500/[0.03] rounded-full blur-[100px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[100%] md:w-[50%] h-[50%] bg-amber-500/[0.03] rounded-full blur-[100px]" />
      </div>

      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-40 bg-white/70 backdrop-blur-xl border-b border-gray-100 h-20">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between px-6 md:px-12">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('spotlight')}>
            <div className="w-9 h-9 bg-gray-900 rounded-[0.8rem] flex items-center justify-center shadow-lg shadow-gray-200">
              <Cpu className="text-white w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-gray-900">{texts.title}</span>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-2">
            <button 
              onClick={() => setView('spotlight')}
              className={cn("px-4 py-2 rounded-full text-sm font-medium transition-all", view === 'spotlight' ? "bg-gray-100 text-gray-900 shadow-sm" : "text-gray-400 hover:bg-gray-50 hover:text-gray-600")}
            >
              {texts.spotlight}
            </button>
            <button 
              onClick={() => setView('marketplace')}
              className={cn("px-4 py-2 rounded-full text-sm font-medium transition-all", view === 'marketplace' ? "bg-gray-100 text-gray-900 shadow-sm" : "text-gray-400 hover:bg-gray-50 hover:text-gray-600")}
            >
              {texts.marketplace}
            </button>
            <button 
              onClick={() => setView('developer')}
              className={cn("px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2", view === 'developer' ? "bg-gray-100 text-gray-900 shadow-sm" : "text-gray-400 hover:bg-gray-50 hover:text-gray-600")}
            >
              <Code className="w-4 h-4" />
              {texts.developer}
            </button>
            
            <div className="w-px h-4 bg-gray-200 mx-4" />

            <button 
              onClick={toggleLang}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-100 shadow-sm text-xs font-bold text-indigo-600 hover:bg-gray-50 transition-all uppercase tracking-wider"
            >
              <Languages className="w-4 h-4" />
              {lang === 'en' ? '中文' : 'English'}
            </button>

            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="ml-2 flex items-center justify-center w-8 h-8 rounded-full bg-white border border-gray-100 shadow-sm text-gray-500 hover:bg-gray-50 hover:text-indigo-600 transition-all"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center gap-2">
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 text-gray-500"
            >
              <Settings className="w-6 h-6" />
            </button>
            <button className="p-2 text-gray-900" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="md:hidden absolute top-20 left-0 right-0 bg-white border-b border-gray-100 p-6 flex flex-col gap-4 shadow-xl z-30"
            >
              <button onClick={() => { setView('spotlight'); setIsMobileMenuOpen(false); }} className="text-left py-2 font-bold text-lg">{texts.spotlight}</button>
              <button onClick={() => { setView('marketplace'); setIsMobileMenuOpen(false); }} className="text-left py-2 font-bold text-lg">{texts.marketplace}</button>
              <button onClick={() => { setView('developer'); setIsMobileMenuOpen(false); }} className="text-left py-2 font-bold text-lg flex items-center gap-2">
                <Code className="w-5 h-5 text-gray-400" />
                {texts.developer}
              </button>
              <div className="h-px bg-gray-100 w-full" />
              <button onClick={() => { toggleLang(); setIsMobileMenuOpen(false); }} className="flex items-center gap-2 py-2 font-bold text-indigo-600">
                <Languages className="w-5 h-5" />
                {lang === 'en' ? '切换到中文' : 'Switch to English'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Main View */}
      <main className="relative pt-32 pb-40 min-h-screen">
        <AnimatePresence mode="wait">
          {view === 'spotlight' ? (
            <Spotlight key="spotlight" onExecute={handleExecuteIntent} lang={lang} />
          ) : view === 'marketplace' ? (
            <Marketplace 
              key="marketplace"
              skills={skills} 
              installedIds={installedSkillIds}
              onInstall={handleInstall}
              onUninstall={handleUninstall}
              lang={lang}
            />
          ) : (
            <DeveloperCenter
              key="developer"
              onPublish={handlePublishSkill}
              lang={lang}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Intent Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm"
            onClick={() => setIsSettingsOpen(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white max-w-md w-full rounded-3xl overflow-hidden shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-500" />
                  {lang === 'en' ? 'Settings' : '系统设置'}
                </h3>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 -mr-2 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 max-h-[70vh] overflow-y-auto">
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      {lang === 'en' ? 'AI Provider' : 'AI 提供商'}
                    </label>
                    <select 
                      value={aiProvider}
                      onChange={(e) => updateAiProvider(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      <option value="gemini">Google Gemini (Default)</option>
                      <option value="custom">Custom (OpenAI Compatible)</option>
                    </select>
                  </div>

                  {aiProvider === 'gemini' ? (
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        {lang === 'en' ? 'Box Router Model' : '魔方路由模型'}
                      </label>
                      <select 
                        value={boxModel}
                        onChange={(e) => updateBoxModel(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                      >
                        <option value="gemini-2.5-flash">gemini-2.5-flash (Default)</option>
                        <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                        <option value="gemini-2.0-flash-exp">gemini-2.0-flash-exp</option>
                      </select>
                      <p className="mt-2 text-xs text-gray-500">
                        {lang === 'en' 
                          ? 'Select the core model used for intent parsing and MCP routing.' 
                          : '选择用于意图解析和 MCP 路由分发的核心大模型。'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                          {lang === 'en' ? 'Base URL' : '自定义基础 URL'}
                        </label>
                        <input 
                          type="text"
                          value={customApiUrl}
                          onChange={(e) => updateCustomConfig(e.target.value, customApiKey, customModel)}
                          placeholder="https://api.openai.com/v1"
                          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white placeholder-gray-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                          {lang === 'en' ? 'API Key' : 'API 密钥'}
                        </label>
                        <input 
                          type="password"
                          value={customApiKey}
                          onChange={(e) => updateCustomConfig(customApiUrl, e.target.value, customModel)}
                          placeholder="sk-..."
                          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white placeholder-gray-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                          {lang === 'en' ? 'Model Name' : '模型名称'}
                        </label>
                        <input 
                          type="text"
                          value={customModel}
                          onChange={(e) => updateCustomConfig(customApiUrl, customApiKey, e.target.value)}
                          placeholder="gpt-4o / deepseek-chat"
                          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white placeholder-gray-400"
                        />
                        <p className="mt-2 text-xs text-gray-500">
                          {lang === 'en' 
                            ? 'Must support JSON mode or output valid JSON.' 
                            : '该模型必须支持 JSON 模式或能够稳定输出 JSON。'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-6 py-2 bg-gray-900 text-white rounded-full font-bold text-sm hover:bg-black transition-colors shadow-md"
                >
                  {lang === 'en' ? 'Close' : '关闭'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {activeIntent && (
          <ResultScreen 
            key="result"
            prompt={activeIntent.prompt} 
            result={activeIntent.result} 
            onBack={() => setActiveIntent(null)}
            onInstall={(skill) => {
              handlePublishSkill(skill);
              handleInstall(skill);
              // Instantly restart execution with the new skill explicitly overridden
              // This triggers the ResultScreen to switch to loading state and perform integration immediately!
              handleExecuteIntent(activeIntent.prompt, skill);
            }}
            lang={lang}
          />
        )}
      </AnimatePresence>

      <footer className="fixed bottom-0 left-0 right-0 p-8 flex justify-center md:justify-start pointer-events-none">
        <div className="px-6 py-2 bg-white/40 backdrop-blur-md rounded-full border border-white/20 shadow-sm text-[10px] uppercase tracking-[0.2em] text-gray-500 font-black">
          {texts.title} v.1.0 MVP / {lang === 'en' ? 'Open-Ecosystem' : '开放生态'}
        </div>
      </footer>
    </div>
  );
}
