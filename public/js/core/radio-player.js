// 数理经纬 · AxiomForge — 经纬电台 · 数理随身听引擎 (原生 <audio> / Media Session / 持久化 / 迷你条 / 电台抽屉)
import {
  RADIO_TRACKS,
  RADIO_CHANNELS,
  RADIO_BY_ID,
  RADIO_META,
} from '../data/radio-manifest.js';

const STORAGE_KEY = 'axiomforge_radio_v1';
const SPEED_STEPS = [0.85, 1.0, 1.25, 1.5];
const SLEEP_STEPS = ['off', '15m', '30m', 'end_of_track'];
const SAVE_INTERVAL_MS = 3000;
const COMPLETE_RATIO = 0.85;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatApproxMinutes(sec) {
  const s = Math.max(0, Number(sec) || 0);
  if (s <= 0) return '约 2 分钟';
  const mins = Math.max(1, Math.round(s / 60));
  return `约 ${mins} 分钟`;
}

export function formatCompactMinutes(sec) {
  const s = Math.max(0, Number(sec) || 0);
  if (s <= 0) return '约2分';
  const mins = Math.max(1, Math.round(s / 60));
  return `约${mins}分`;
}

export function hasRadioTrack(id) {
  return Boolean(id && Object.prototype.hasOwnProperty.call(RADIO_BY_ID, id));
}

export function getRadioTrack(id) {
  return id && Object.prototype.hasOwnProperty.call(RADIO_BY_ID, id) ? RADIO_BY_ID[id] : null;
}

export function getChannelTracks(channelId = 'all') {
  if (channelId === 'history') {
    return RADIO_TRACKS.filter((t) => t.channel === 'history');
  }
  if (channelId === 'topics') {
    return RADIO_TRACKS.filter((t) => t.channel === 'topics');
  }
  return RADIO_TRACKS;
}

export function getChannelStats(channelId = 'all', completedSet = null) {
  const list = getChannelTracks(channelId);
  const totalSec = list.reduce((sum, t) => sum + (Number(t.durationSec) || 0), 0);
  const listenedCount = completedSet
    ? list.reduce((cnt, t) => cnt + (completedSet.has(t.id) ? 1 : 0), 0)
    : 0;
  return {
    count: list.length,
    totalDurationSec: totalSec,
    totalApproxMin: Math.max(0, Math.round(totalSec / 60)),
    listenedCount,
  };
}

function getChannelDisplayName(channel) {
  if (channel === 'history') return '数学史脉频道';
  if (channel === 'topics') return '核心专题精讲';
  return '经纬电台';
}

function getChannelShortBadge(channel) {
  if (channel === 'history') return '史脉';
  if (channel === 'topics') return '专题';
  return '电台';
}

// ==================== DYNAMIC PNG ARTWORK FOR MEDIA SESSION ====================

const artworkCache = new Map();

function getMediaSessionArtworkUrl(channel) {
  const key = channel === 'history' ? 'history' : 'topics';
  if (artworkCache.has(key)) return artworkCache.get(key);
  if (typeof document === 'undefined') return '';

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const isHistory = key === 'history';

    // Editorial Obsidian & Indigo/Amber Gradient Background
    const bg = ctx.createLinearGradient(0, 0, 512, 512);
    if (isHistory) {
      bg.addColorStop(0, '#131522');
      bg.addColorStop(1, '#1F1B16');
    } else {
      bg.addColorStop(0, '#0B0D18');
      bg.addColorStop(1, '#161B36');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle Radial Aura
    const glow = ctx.createRadialGradient(256, 204, 18, 256, 204, 232);
    glow.addColorStop(0, isHistory ? 'rgba(245, 158, 11, 0.28)' : 'rgba(129, 140, 248, 0.30)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);

    // Border Hairline
    ctx.strokeStyle = isHistory ? 'rgba(245, 158, 11, 0.28)' : 'rgba(129, 140, 248, 0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 464, 464);

    // Hexagonal Meridian Math Emblem (AxiomForge)
    const accent = isHistory ? '#F59E0B' : '#818CF8';
    ctx.save();
    ctx.translate(256, 200);

    const rOuter = 94;
    const rInner = 54;
    const hexVerts = (r) => {
      const pts = [];
      for (let i = 0; i < 6; i += 1) {
        const ang = ((i * 60 - 90) * Math.PI) / 180;
        pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
      }
      return pts;
    };

    const outer = hexVerts(rOuter);
    const inner = hexVerts(rInner);

    // Outer hexagon
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    outer.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();

    // Inner hexagon
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 3;
    ctx.beginPath();
    inner.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();

    // Meridian axes connecting opposite vertices
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(outer[i][0], outer[i][1]);
      ctx.lineTo(outer[i + 3][0], outer[i + 3][1]);
      ctx.stroke();
    }

    // Center axiom node
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Editorial Typography
    ctx.fillStyle = accent;
    ctx.font = '600 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AXIOMFORGE RADIO', 256, 344);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 40px sans-serif';
    ctx.fillText('经纬电台 · 数理随身听', 256, 404);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.font = '500 24px sans-serif';
    ctx.fillText(isHistory ? '数学史脉频道 · 24 讲' : '核心专题精讲 · 16 讲', 256, 448);

    const url = canvas.toDataURL('image/png');
    artworkCache.set(key, url);
    return url;
  } catch {
    return '';
  }
}

// ==================== SVG ICONS ====================

const ICONS = {
  play: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>`,
  pause: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4.5" height="16" rx="1.2"></rect><rect x="13.5" y="4" width="4.5" height="16" rx="1.2"></rect></svg>`,
  back15: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path><text x="12" y="15.2" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none" font-family="ui-monospace,monospace">15</text></svg>`,
  next: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"></polygon><rect x="17" y="4" width="2.5" height="16" rx="1"></rect></svg>`,
  prev: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="19 4 9 12 19 20 19 4"></polygon><rect x="4.5" y="4" width="2.5" height="16" rx="1"></rect></svg>`,
  moon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`,
  list: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><circle cx="4" cy="6" r="1"></circle><circle cx="4" cy="12" r="1"></circle><circle cx="4" cy="18" r="1"></circle></svg>`,
  close: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
  headphones: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>`,
};

// ==================== SINGLETON ENGINE ====================

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

class RadioPlayerEngine {
  constructor() {
    this.audio = null;
    this.initialized = false;
    this.nav = null;
    this.toastFn = null;
    this.openDrawerFn = null;
    this.closeDrawersFn = null;

    this.listeners = new Set();
    this.barEl = null;
    this.isSeeking = false;
    this.seekPreviewSec = 0;
    this.lastSaveAt = 0;
    this.lastPosStateAt = 0;
    this.pendingSeekSec = null;
    this.sleepInterval = null;

    const saved = loadPersistedState();
    const initialTrackId =
      saved.trackId && hasRadioTrack(saved.trackId)
        ? saved.trackId
        : RADIO_TRACKS[0]?.id || '';

    const savedRate = Number(saved.playbackRate);
    const validRate = SPEED_STEPS.includes(savedRate) ? savedRate : 1.0;

    const savedChannel = ['all', 'history', 'topics'].includes(saved.activeChannel)
      ? saved.activeChannel
      : 'all';

    const savedCompleted = Array.isArray(saved.completedIds)
      ? saved.completedIds.filter((id) => hasRadioTrack(id))
      : [];

    this.positions =
      saved.positions && typeof saved.positions === 'object' ? { ...saved.positions } : {};
    if (initialTrackId && Number(saved.currentTime) > 0 && !this.positions[initialTrackId]) {
      this.positions[initialTrackId] = Number(saved.currentTime);
    }

    this.state = {
      activeTrackId: initialTrackId,
      isPlaying: false,
      isLoading: false,
      isBarVisible: false,
      currentTime: Number(this.positions[initialTrackId] || 0),
      duration: Number(getRadioTrack(initialTrackId)?.durationSec || 0),
      playbackRate: validRate,
      autoPlayNext: saved.autoPlayNext !== false,
      sleepMode: 'off', // 'off' | '15m' | '30m' | 'end_of_track'
      sleepRemainingSec: 0,
      drawerChannel: savedChannel,
      queueChannel: savedChannel,
      scriptExpanded: false,
      completedIds: new Set(savedCompleted),
    };
  }

  init({ nav = null, toast = null, openDrawer = null, closeDrawers = null } = {}) {
    this.nav = nav;
    this.toastFn = toast;
    this.openDrawerFn = openDrawer;
    this.closeDrawersFn = closeDrawers;

    if (this.initialized) return;
    this.initialized = true;

    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.playsInline = true;
    this.audio.playbackRate = this.state.playbackRate;

    this._bindAudioEvents();
    this._bindMediaSession();
    this._mountMiniBar();
    this._bindDrawerDelegation();

    window.addEventListener('beforeunload', () => this._persistState());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this._persistState();
      }
    });

    this._notify('init');
  }

  _toast(msg, type = 'info') {
    if (typeof this.toastFn === 'function') {
      this.toastFn(msg, type);
    } else if (typeof this.nav?.toast === 'function') {
      this.nav.toast(msg, type);
    }
  }

  getState() {
    const activeTrack = getRadioTrack(this.state.activeTrackId);
    return {
      ...this.state,
      activeTrack,
      hasTracks: RADIO_TRACKS.length > 0,
      completedIds: new Set(this.state.completedIds),
    };
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _notify(reason = 'state') {
    const snap = this.getState();
    this._syncMiniBar(reason);
    if (reason === 'time') {
      this._syncDrawerTimeOnly();
    } else if (this._isDrawerOpen()) {
      this.renderDrawer();
    }
    for (const fn of this.listeners) {
      try {
        fn(snap, reason);
      } catch {
        // isolate subscriber errors
      }
    }
  }

  _persistState() {
    try {
      const tid = this.state.activeTrackId;
      if (tid) {
        const t = Math.floor(this.state.currentTime || 0);
        if (t > 2) {
          this.positions[tid] = t;
        } else {
          delete this.positions[tid];
        }
      }
      // Keep positions map compact (max 45 entries)
      const posEntries = Object.entries(this.positions).slice(-45);
      const compactPositions = Object.fromEntries(posEntries);
      this.positions = compactPositions;

      const payload = {
        trackId: this.state.activeTrackId,
        currentTime: Math.floor(this.state.currentTime || 0),
        positions: compactPositions,
        playbackRate: this.state.playbackRate,
        autoPlayNext: this.state.autoPlayNext,
        activeChannel: this.state.drawerChannel,
        completedIds: [...this.state.completedIds],
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      this.lastSaveAt = Date.now();
    } catch {
      // ignore storage quota errors
    }
  }

  _bindAudioEvents() {
    const audio = this.audio;
    if (!audio) return;

    audio.addEventListener('loadstart', () => {
      this.state.isLoading = true;
      this._notify('loading');
    });

    audio.addEventListener('loadedmetadata', () => {
      const dur = Number(audio.duration);
      if (Number.isFinite(dur) && dur > 0) {
        this.state.duration = dur;
      }
      audio.playbackRate = this.state.playbackRate;
      if (this.pendingSeekSec !== null) {
        const target = Math.min(
          Math.max(0, this.pendingSeekSec),
          Math.max(0, (this.state.duration || 0) - 2)
        );
        this.pendingSeekSec = null;
        if (target > 1) {
          try {
            audio.currentTime = target;
            this.state.currentTime = target;
          } catch {
            // ignore
          }
        }
      }
      this._updateMediaSessionPosition();
      this._notify('metadata');
    });

    audio.addEventListener('canplay', () => {
      this.state.isLoading = false;
      this._notify('canplay');
    });

    audio.addEventListener('play', () => {
      this.state.isPlaying = true;
      this.state.isLoading = false;
      this._setBarVisible(true);
      this._updateMediaSessionPlaybackState();
      this._updateMediaSessionMetadata();
      this._updateMediaSessionPosition();
      this._notify('play');
    });

    audio.addEventListener('pause', () => {
      this.state.isPlaying = false;
      this._updateMediaSessionPlaybackState();
      this._updateMediaSessionPosition();
      this._persistState();
      this._notify('pause');
    });

    audio.addEventListener('timeupdate', () => {
      if (this.isSeeking) return;
      const cur = Number(audio.currentTime) || 0;
      const dur = Number(audio.duration);
      this.state.currentTime = cur;
      if (Number.isFinite(dur) && dur > 0) {
        this.state.duration = dur;
      }

      // Auto-mark listened at >= 85%
      const effDur = this.state.duration || getRadioTrack(this.state.activeTrackId)?.durationSec || 0;
      let justCompleted = false;
      if (
        this.state.activeTrackId &&
        effDur > 0 &&
        cur / effDur >= COMPLETE_RATIO &&
        !this.state.completedIds.has(this.state.activeTrackId)
      ) {
        this.state.completedIds.add(this.state.activeTrackId);
        justCompleted = true;
        this._persistState();
      }

      const now = Date.now();
      if (now - this.lastSaveAt >= SAVE_INTERVAL_MS) {
        this._persistState();
      }
      if (now - this.lastPosStateAt >= 4000) {
        this._updateMediaSessionPosition();
      }

      this._notify(justCompleted ? 'completed' : 'time');
    });

    audio.addEventListener('seeked', () => {
      this.state.currentTime = Number(audio.currentTime) || 0;
      this._updateMediaSessionPosition();
      this._persistState();
      this._notify('seek');
    });

    audio.addEventListener('ended', () => {
      const finishedId = this.state.activeTrackId;
      this.state.isPlaying = false;
      if (finishedId) {
        this.state.completedIds.add(finishedId);
        delete this.positions[finishedId];
      }
      this._persistState();

      // Sleep timer: end of current track
      if (this.state.sleepMode === 'end_of_track') {
        this.setSleepTimer('off', { silent: true });
        this._toast('本讲已播完，定时关闭已暂停数理随身听。', 'info');
        this._notify('ended');
        return;
      }

      if (this.state.autoPlayNext) {
        const next = this._getAdjacentTrack(1);
        if (next) {
          this.playTrack(next.id, { channel: this.state.queueChannel, restart: true });
          return;
        }
        this._toast('本频道节目已全部听完！', 'success');
      }
      this._updateMediaSessionPlaybackState();
      this._notify('ended');
    });

    audio.addEventListener('error', () => {
      this.state.isPlaying = false;
      this.state.isLoading = false;
      this._updateMediaSessionPlaybackState();
      this._toast('音频文件暂不可用或加载中断，请稍后重试。', 'warn');
      this._notify('error');
    });
  }

  _bindMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const handlers = [
      ['play', () => this.resumeOrPlay()],
      ['pause', () => this.pause()],
      ['previoustrack', () => this.prevTrack()],
      ['nexttrack', () => this.nextTrack()],
      ['seekbackward', (details) => this.seekBy(-(Number(details?.seekOffset) || 15))],
      ['seekforward', (details) => this.seekBy(Number(details?.seekOffset) || 15)],
      [
        'seekto',
        (details) => {
          if (details && typeof details.seekTime === 'number') {
            this.seekTo(details.seekTime);
          }
        },
      ],
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // unsupported action in this browser
      }
    }
  }

  _updateMediaSessionMetadata() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof MediaMetadata === 'undefined') return;
    const track = getRadioTrack(this.state.activeTrackId);
    if (!track) return;
    try {
      const cover = getMediaSessionArtworkUrl(track.channel);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: getChannelDisplayName(track.channel),
        album: '经纬电台 · 数理随身听',
        artwork: cover ? [{ src: cover, sizes: '512x512', type: 'image/png' }] : [],
      });
    } catch {
      // ignore MediaMetadata errors
    }
  }

  _updateMediaSessionPlaybackState() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = this.state.isPlaying
        ? 'playing'
        : this.state.activeTrackId
          ? 'paused'
          : 'none';
    } catch {
      // ignore
    }
  }

  _updateMediaSessionPosition() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof navigator.mediaSession.setPositionState !== 'function') return;
    const dur = Number(this.audio?.duration);
    const pos = Number(this.audio?.currentTime);
    if (!Number.isFinite(dur) || dur <= 0 || !Number.isFinite(pos) || pos < 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: dur,
        playbackRate: this.state.playbackRate || 1,
        position: Math.min(pos, dur),
      });
      this.lastPosStateAt = Date.now();
    } catch {
      // ignore out-of-range errors
    }
  }

  _setBarVisible(visible) {
    const next = Boolean(visible) && RADIO_TRACKS.length > 0;
    if (this.state.isBarVisible !== next) {
      this.state.isBarVisible = next;
    }
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('has-radio-bar', next);
    }
    if (this.barEl) {
      this.barEl.classList.toggle('is-visible', next);
      this.barEl.setAttribute('aria-hidden', String(!next));
    }
  }

  _getQueue() {
    return getChannelTracks(this.state.queueChannel);
  }

  _getAdjacentTrack(offset) {
    let queue = this._getQueue();
    if (!queue.length) queue = RADIO_TRACKS;
    if (!queue.length) return null;
    const idx = queue.findIndex((t) => t.id === this.state.activeTrackId);
    if (idx < 0) return queue[0];
    const nextIdx = idx + offset;
    if (nextIdx < 0 || nextIdx >= queue.length) return null;
    return queue[nextIdx];
  }

  // ==================== PUBLIC PLAYBACK ACTIONS ====================

  async playTrack(trackId, { channel = null, restart = false, openBar = true } = {}) {
    if (!RADIO_TRACKS.length) {
      this._toast('电台音频正在合成就绪中，请稍候。', 'info');
      return;
    }
    const track = getRadioTrack(trackId) || RADIO_TRACKS[0];
    if (!track || !this.audio) return;

    if (channel && ['all', 'history', 'topics'].includes(channel)) {
      this.state.queueChannel = channel;
      this.state.drawerChannel = channel;
    } else if (
      this.state.queueChannel !== 'all' &&
      this.state.queueChannel !== track.channel
    ) {
      this.state.queueChannel = track.channel;
    }

    const isSameTrack = this.state.activeTrackId === track.id && Boolean(this.audio.src);
    this.state.activeTrackId = track.id;
    this.state.scriptExpanded = false;

    if (openBar) this._setBarVisible(true);

    if (!isSameTrack) {
      const savedPos = restart ? 0 : Number(this.positions[track.id] || 0);
      const trackDur = Number(track.durationSec) || 0;
      const resumePos =
        savedPos > 2 && (trackDur === 0 || savedPos < trackDur - 5) ? savedPos : 0;

      this.state.currentTime = resumePos;
      this.state.duration = trackDur;
      this.pendingSeekSec = resumePos > 0 ? resumePos : null;
      this.state.isLoading = true;
      this.audio.src = track.audioUrl;
      this.audio.load();
    } else if (restart) {
      try {
        this.audio.currentTime = 0;
        this.state.currentTime = 0;
      } catch {
        // ignore
      }
    }

    this.audio.playbackRate = this.state.playbackRate;
    this._updateMediaSessionMetadata();
    this._persistState();
    this._notify('track');

    try {
      await this.audio.play();
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      this.state.isPlaying = false;
      this.state.isLoading = false;
      this._notify('pause');
      if (err && err.name === 'NotAllowedError') {
        this._toast('浏览器拦截了自动播放，请再次点击播放按钮。', 'warn');
      }
    }
  }

  toggleTrack(trackId, opts = {}) {
    if (this.state.activeTrackId === trackId && this.state.isPlaying) {
      this.pause();
      return;
    }
    if (this.state.activeTrackId === trackId && this.audio?.src && !this.state.isPlaying) {
      this.resumeOrPlay();
      return;
    }
    this.playTrack(trackId, opts);
  }

  playChannel(channelId = 'all') {
    const ch = ['all', 'history', 'topics'].includes(channelId) ? channelId : 'all';
    const list = getChannelTracks(ch);
    if (!list.length) {
      this._toast('当前频道暂无可播放节目。', 'info');
      return;
    }
    this.state.drawerChannel = ch;
    this.state.queueChannel = ch;

    // If already playing a track in this channel, toggle pause
    const active = getRadioTrack(this.state.activeTrackId);
    if (active && (ch === 'all' || active.channel === ch) && this.state.isPlaying) {
      this.pause();
      return;
    }
    if (active && (ch === 'all' || active.channel === ch) && this.audio?.src) {
      this.resumeOrPlay();
      return;
    }

    // Pick first unplayed track in this channel, or first track if all listened
    const nextUnplayed = list.find((t) => !this.state.completedIds.has(t.id)) || list[0];
    this.playTrack(nextUnplayed.id, { channel: ch });
  }

  async resumeOrPlay() {
    if (!RADIO_TRACKS.length) {
      this._toast('电台音频正在合成中，请稍候。', 'info');
      return;
    }
    if (!this.state.activeTrackId || !this.audio?.src) {
      const fallback = this.state.activeTrackId || RADIO_TRACKS[0].id;
      await this.playTrack(fallback, { channel: this.state.queueChannel });
      return;
    }
    this._setBarVisible(true);
    try {
      this.audio.playbackRate = this.state.playbackRate;
      await this.audio.play();
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      this.state.isPlaying = false;
      this._notify('pause');
    }
  }

  pause() {
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    } else {
      this.state.isPlaying = false;
      this._notify('pause');
    }
  }

  togglePlayPause() {
    if (this.state.isPlaying) {
      this.pause();
    } else {
      this.resumeOrPlay();
    }
  }

  stopAndHide() {
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
    this.state.isPlaying = false;
    this._clearSleepInterval();
    this.state.sleepMode = 'off';
    this.state.sleepRemainingSec = 0;
    this._setBarVisible(false);
    this._persistState();
    this._updateMediaSessionPlaybackState();
    this._notify('stop');
  }

  nextTrack() {
    const next = this._getAdjacentTrack(1);
    if (next) {
      this.playTrack(next.id, { channel: this.state.queueChannel, restart: true });
    } else {
      this._toast('已经是本频道最后一讲。', 'info');
    }
  }

  prevTrack() {
    if ((this.state.currentTime || 0) > 6 && this.audio?.src) {
      this.seekTo(0);
      return;
    }
    const prev = this._getAdjacentTrack(-1);
    if (prev) {
      this.playTrack(prev.id, { channel: this.state.queueChannel, restart: true });
    } else {
      this.seekTo(0);
    }
  }

  seekBy(deltaSec) {
    if (!this.audio) return;
    const dur =
      Number(this.audio.duration) ||
      this.state.duration ||
      getRadioTrack(this.state.activeTrackId)?.durationSec ||
      0;
    const base = Number(this.audio.currentTime) || this.state.currentTime || 0;
    const target = Math.max(0, dur > 0 ? Math.min(dur, base + deltaSec) : base + deltaSec);
    this.seekTo(target);
  }

  seekTo(sec) {
    const dur =
      Number(this.audio?.duration) ||
      this.state.duration ||
      getRadioTrack(this.state.activeTrackId)?.durationSec ||
      0;
    const clamped = Math.max(0, dur > 0 ? Math.min(dur, Number(sec) || 0) : Math.max(0, Number(sec) || 0));
    this.state.currentTime = clamped;
    if (this.audio && this.audio.src && this.audio.readyState >= 1) {
      try {
        this.audio.currentTime = clamped;
      } catch {
        this.pendingSeekSec = clamped;
      }
    } else {
      this.pendingSeekSec = clamped;
    }
    this._updateMediaSessionPosition();
    this._persistState();
    this._notify('seek');
  }

  cycleSpeed() {
    const idx = SPEED_STEPS.indexOf(this.state.playbackRate);
    const nextRate = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
    this.setSpeed(nextRate);
  }

  setSpeed(rate) {
    const r = SPEED_STEPS.includes(Number(rate)) ? Number(rate) : 1.0;
    this.state.playbackRate = r;
    if (this.audio) this.audio.playbackRate = r;
    this._updateMediaSessionPosition();
    this._persistState();
    this._toast(`播放倍速已切换为 ${r.toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1')}x`, 'info');
    this._notify('speed');
  }

  _clearSleepInterval() {
    if (this.sleepInterval) {
      clearInterval(this.sleepInterval);
      this.sleepInterval = null;
    }
  }

  cycleSleepTimer() {
    const idx = SLEEP_STEPS.indexOf(this.state.sleepMode);
    const nextMode = SLEEP_STEPS[(idx + 1) % SLEEP_STEPS.length];
    this.setSleepTimer(nextMode);
  }

  setSleepTimer(mode, { silent = false } = {}) {
    this._clearSleepInterval();
    const valid = SLEEP_STEPS.includes(mode) ? mode : 'off';
    this.state.sleepMode = valid;

    if (valid === '15m' || valid === '30m') {
      this.state.sleepRemainingSec = valid === '15m' ? 900 : 1800;
      this.sleepInterval = setInterval(() => {
        if (this.state.sleepRemainingSec <= 1) {
          this._clearSleepInterval();
          this.state.sleepMode = 'off';
          this.state.sleepRemainingSec = 0;
          this.pause();
          this._toast('定时关闭已到，数理随身听已暂停，祝休息愉快。', 'info');
          this._notify('sleep');
          return;
        }
        this.state.sleepRemainingSec -= 1;
        this._notify('sleep');
      }, 1000);
      if (!silent) {
        this._toast(`已开启定时关闭：${valid === '15m' ? '15 分钟后' : '30 分钟后'}自动暂停`, 'info');
      }
    } else if (valid === 'end_of_track') {
      this.state.sleepRemainingSec = 0;
      if (!silent) this._toast('已开启定时关闭：播完本讲后自动暂停', 'info');
    } else {
      this.state.sleepRemainingSec = 0;
      if (!silent) this._toast('已关闭定时睡眠', 'info');
    }
    this._notify('sleep');
  }

  toggleAutoPlayNext() {
    this.state.autoPlayNext = !this.state.autoPlayNext;
    this._persistState();
    this._toast(
      this.state.autoPlayNext ? '已开启自动连播：本讲结束自动衔接下一讲' : '已关闭自动连播：播完本讲即停',
      'info'
    );
    this._notify('autonext');
  }

  setDrawerChannel(channelId) {
    const ch = ['all', 'history', 'topics'].includes(channelId) ? channelId : 'all';
    this.state.drawerChannel = ch;
    this._persistState();
    this._notify('channel');
  }

  toggleScriptExpanded() {
    this.state.scriptExpanded = !this.state.scriptExpanded;
    this._notify('script');
  }

  openRadioDrawer(channel = null) {
    if (channel && ['all', 'history', 'topics'].includes(channel)) {
      this.state.drawerChannel = channel;
    }
    if (typeof this.openDrawerFn === 'function') {
      this.openDrawerFn('radio');
    } else if (typeof this.nav?.openDrawer === 'function') {
      this.nav.openDrawer('radio');
    }
    this.renderDrawer();
  }

  closeRadioDrawer() {
    if (typeof this.closeDrawersFn === 'function') {
      this.closeDrawersFn();
    } else if (typeof this.nav?.closeDrawers === 'function') {
      this.nav.closeDrawers();
    }
  }

  jumpToTrackSource(trackId) {
    const track = getRadioTrack(trackId || this.state.activeTrackId);
    if (!track || !this.nav) return;
    this.closeRadioDrawer();
    if (track.targetView === 'history') {
      this.nav.openMilestone?.(track.targetId || track.id);
    } else if (track.targetView === 'curriculum') {
      this.nav.openTopic?.(track.targetId || track.id);
    }
  }

  // ==================== MINI PLAYER BAR DOM ====================

  _mountMiniBar() {
    if (typeof document === 'undefined') return;
    let host = document.getElementById('qf-radio-bar-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'qf-radio-bar-host';
      document.body.appendChild(host);
    }

    host.innerHTML = `
      <div id="qf-radio-bar" class="qf-radio-bar" role="region" aria-label="数理随身听迷你播放器" aria-hidden="true">
        <div class="qf-bar-seek-wrap" data-bar-seek role="slider" aria-label="播放进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
          <div class="qf-bar-seek-track">
            <div class="qf-bar-seek-fill" data-bar-fill></div>
            <div class="qf-bar-seek-thumb" data-bar-thumb></div>
          </div>
        </div>

        <div class="qf-bar-inner">
          <button type="button" class="qf-bar-meta" data-bar-action="open-drawer" title="展开经纬电台随身听抽屉">
            <span class="qf-channel-pill is-history" data-bar-channel>史脉</span>
            <span class="qf-bar-titles">
              <span class="qf-bar-title" data-bar-title>经纬电台 · 数理随身听</span>
              <span class="qf-bar-sub">
                <span data-bar-sub>点击展开 40 讲节目单</span>
                <span class="qf-bar-sub-mobile-time" data-bar-time-mobile></span>
              </span>
            </span>
          </button>

          <div class="qf-bar-controls">
            <button type="button" class="qf-util-btn qf-bar-mobile-side" data-bar-action="speed" title="切换播放倍速" aria-label="切换播放倍速">
              <span data-bar-speed-mobile>1.0x</span>
            </button>

            <button type="button" class="qf-ctrl-btn" data-bar-action="back15" title="后退 15 秒" aria-label="后退 15 秒">
              ${ICONS.back15}
            </button>

            <button type="button" class="qf-ctrl-btn qf-ctrl-btn-play" data-bar-action="toggle" title="播放 / 暂停" aria-label="播放或暂停">
              <span data-bar-play-icon style="display:inline-flex;">${ICONS.play}</span>
            </button>

            <button type="button" class="qf-ctrl-btn" data-bar-action="next" title="下一讲" aria-label="下一讲">
              ${ICONS.next}
            </button>

            <button type="button" class="qf-util-btn qf-bar-mobile-side" data-bar-action="sleep" title="定时关闭" aria-label="定时关闭">
              ${ICONS.moon}
              <span data-bar-sleep-mobile></span>
            </button>
          </div>

          <div class="qf-bar-utils">
            <span class="qf-bar-time" data-bar-time>00:00 / 00:00</span>

            <button type="button" class="qf-util-btn qf-btn-speed-desktop tabular-nums" data-bar-action="speed" title="循环切换倍速 (0.85x / 1.0x / 1.25x / 1.5x)">
              <span data-bar-speed>1.0x</span>
            </button>

            <button type="button" class="qf-util-btn qf-btn-sleep-desktop" data-bar-action="sleep" title="定时关闭 (关闭 / 15分钟 / 30分钟 / 播完本讲)">
              ${ICONS.moon}
              <span class="qf-util-label-desktop" data-bar-sleep-label>定时</span>
              <span class="qf-sleep-badge" data-bar-sleep-badge hidden></span>
            </button>

            <button type="button" class="qf-util-btn" data-bar-action="open-drawer" title="展开电台节目单与伴读讲义" aria-label="展开电台抽屉">
              ${ICONS.list}
              <span class="qf-util-label-desktop">节目单</span>
            </button>

            <button type="button" class="qf-util-btn qf-util-btn-icon" data-bar-action="close" title="停止播放并收起随身听" aria-label="停止播放并关闭随身听">
              ${ICONS.close}
            </button>
          </div>
        </div>
      </div>
    `;

    this.barEl = host.querySelector('#qf-radio-bar');
    if (!this.barEl) return;

    this.barEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bar-action]');
      if (!btn) return;
      const act = btn.dataset.barAction;
      if (act === 'toggle') this.togglePlayPause();
      else if (act === 'back15') this.seekBy(-15);
      else if (act === 'next') this.nextTrack();
      else if (act === 'speed') this.cycleSpeed();
      else if (act === 'sleep') this.cycleSleepTimer();
      else if (act === 'open-drawer') this.openRadioDrawer();
      else if (act === 'close') this.stopAndHide();
    });

    // Interactive click + drag seek bar
    const seekEl = this.barEl.querySelector('[data-bar-seek]');
    if (seekEl) {
      const computeRatio = (clientX) => {
        const rect = seekEl.getBoundingClientRect();
        if (!rect.width) return 0;
        return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      };

      const applyPreview = (ratio) => {
        const dur = this._effectiveDuration();
        this.seekPreviewSec = ratio * dur;
        this._paintSeekBar(this.seekPreviewSec, dur);
      };

      seekEl.addEventListener('pointerdown', (e) => {
        this.isSeeking = true;
        seekEl.classList.add('is-dragging');
        try {
          seekEl.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        applyPreview(computeRatio(e.clientX));
      });

      seekEl.addEventListener('pointermove', (e) => {
        if (!this.isSeeking) return;
        applyPreview(computeRatio(e.clientX));
      });

      const endSeek = (e) => {
        if (!this.isSeeking) return;
        this.isSeeking = false;
        seekEl.classList.remove('is-dragging');
        try {
          seekEl.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        const ratio = computeRatio(e.clientX);
        const dur = this._effectiveDuration();
        this.seekTo(ratio * dur);
      };

      seekEl.addEventListener('pointerup', endSeek);
      seekEl.addEventListener('pointercancel', endSeek);

      seekEl.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.seekBy(-10);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.seekBy(10);
        }
      });
    }
  }

  _effectiveDuration() {
    const track = getRadioTrack(this.state.activeTrackId);
    return Number(this.state.duration) || Number(track?.durationSec) || 0;
  }

  _paintSeekBar(curSec, durSec) {
    if (!this.barEl) return;
    const pct = durSec > 0 ? Math.max(0, Math.min(100, (curSec / durSec) * 100)) : 0;
    const fill = this.barEl.querySelector('[data-bar-fill]');
    const thumb = this.barEl.querySelector('[data-bar-thumb]');
    const seekEl = this.barEl.querySelector('[data-bar-seek]');
    const timeStr = `${formatDuration(curSec)} / ${formatDuration(durSec)}`;

    if (fill) fill.style.width = `${pct.toFixed(2)}%`;
    if (thumb) thumb.style.left = `${pct.toFixed(2)}%`;
    if (seekEl) seekEl.setAttribute('aria-valuenow', String(Math.round(pct)));

    const timeEl = this.barEl.querySelector('[data-bar-time]');
    if (timeEl) timeEl.textContent = timeStr;
    const timeMob = this.barEl.querySelector('[data-bar-time-mobile]');
    if (timeMob) timeMob.textContent = ` · ${timeStr}`;
  }

  _getSleepShortTag() {
    if (this.state.sleepMode === '15m' || this.state.sleepMode === '30m') {
      return formatDuration(this.state.sleepRemainingSec);
    }
    if (this.state.sleepMode === 'end_of_track') {
      return '本讲';
    }
    return '';
  }

  _formatRateLabel(rate) {
    const r = Number(rate) || 1;
    if (r === 1) return '1.0x';
    return `${r}x`;
  }

  _syncMiniBar(reason) {
    if (!this.barEl) return;
    const dur = this._effectiveDuration();
    const cur = this.isSeeking ? this.seekPreviewSec : this.state.currentTime || 0;
    this._paintSeekBar(cur, dur);

    if (reason === 'time') return;

    const track = getRadioTrack(this.state.activeTrackId);
    const chEl = this.barEl.querySelector('[data-bar-channel]');
    const titleEl = this.barEl.querySelector('[data-bar-title]');
    const subEl = this.barEl.querySelector('[data-bar-sub]');
    const playIcon = this.barEl.querySelector('[data-bar-play-icon]');
    const speedEl = this.barEl.querySelector('[data-bar-speed]');
    const speedMob = this.barEl.querySelector('[data-bar-speed-mobile]');
    const sleepBadge = this.barEl.querySelector('[data-bar-sleep-badge]');
    const sleepLabel = this.barEl.querySelector('[data-bar-sleep-label]');
    const sleepMob = this.barEl.querySelector('[data-bar-sleep-mobile]');
    const sleepBtns = this.barEl.querySelectorAll('[data-bar-action="sleep"]');

    if (track) {
      if (chEl) {
        chEl.textContent = getChannelShortBadge(track.channel);
        chEl.className = `qf-channel-pill ${track.channel === 'history' ? 'is-history' : 'is-topics'}`;
      }
      if (titleEl) titleEl.textContent = track.title;
      if (subEl) subEl.textContent = `${track.groupName}${track.year ? ` · ${track.year}` : ''}`;
    }

    if (playIcon) {
      playIcon.innerHTML = this.state.isPlaying ? ICONS.pause : ICONS.play;
    }

    const rateText = this._formatRateLabel(this.state.playbackRate);
    if (speedEl) speedEl.textContent = rateText;
    if (speedMob) speedMob.textContent = rateText;

    const sleepTag = this._getSleepShortTag();
    const sleepOn = Boolean(sleepTag);
    sleepBtns.forEach((b) => b.classList.toggle('is-active', sleepOn));
    if (sleepBadge) {
      sleepBadge.textContent = sleepTag;
      sleepBadge.hidden = !sleepOn;
    }
    if (sleepLabel) {
      sleepLabel.hidden = sleepOn;
    }
    if (sleepMob) {
      sleepMob.textContent = sleepTag || '定时';
    }
  }

  // ==================== RADIO DRAWER DOM ====================

  _isDrawerOpen() {
    if (typeof document === 'undefined') return false;
    const el = document.getElementById('drawer-radio');
    return Boolean(el && el.classList.contains('open'));
  }

  _syncDrawerTimeOnly() {
    if (!this._isDrawerOpen()) return;
    const body = document.getElementById('radio-drawer-body');
    if (!body) return;
    const dur = this._effectiveDuration();
    const cur = this.state.currentTime || 0;
    const slider = body.querySelector('[data-drawer-slider]');
    const curEl = body.querySelector('[data-drawer-cur-time]');
    const durEl = body.querySelector('[data-drawer-dur-time]');
    if (slider && !this.isSeeking) {
      slider.max = String(Math.max(1, Math.floor(dur)));
      slider.value = String(Math.floor(cur));
    }
    if (curEl) curEl.textContent = formatDuration(cur);
    if (durEl) durEl.textContent = formatDuration(dur);
  }

  _bindDrawerDelegation() {
    if (typeof document === 'undefined') return;
    const body = document.getElementById('radio-drawer-body');
    if (!body) return;

    body.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-radio-tab]');
      if (tab) {
        this.setDrawerChannel(tab.dataset.radioTab);
        return;
      }

      const playChBtn = e.target.closest('[data-radio-play-channel]');
      if (playChBtn) {
        this.playChannel(playChBtn.dataset.radioPlayChannel);
        return;
      }

      const autoBtn = e.target.closest('[data-radio-autonext]');
      if (autoBtn) {
        this.toggleAutoPlayNext();
        return;
      }

      const trackRow = e.target.closest('[data-radio-track]');
      if (trackRow) {
        const tid = trackRow.dataset.radioTrack;
        this.toggleTrack(tid, { channel: this.state.drawerChannel });
        return;
      }

      const focusAct = e.target.closest('[data-focus-action]');
      if (focusAct) {
        const act = focusAct.dataset.focusAction;
        if (act === 'toggle') this.togglePlayPause();
        else if (act === 'back15') this.seekBy(-15);
        else if (act === 'next') this.nextTrack();
        else if (act === 'prev') this.prevTrack();
        else if (act === 'speed') this.cycleSpeed();
        else if (act === 'sleep') this.cycleSleepTimer();
        else if (act === 'toggle-script') this.toggleScriptExpanded();
        else if (act === 'jump') this.jumpToTrackSource(focusAct.dataset.trackId);
      }
    });

    body.addEventListener('input', (e) => {
      const slider = e.target.closest('[data-drawer-slider]');
      if (!slider) return;
      this.isSeeking = true;
      const val = Number(slider.value) || 0;
      const curEl = body.querySelector('[data-drawer-cur-time]');
      if (curEl) curEl.textContent = formatDuration(val);
    });

    body.addEventListener('change', (e) => {
      const slider = e.target.closest('[data-drawer-slider]');
      if (!slider) return;
      this.isSeeking = false;
      this.seekTo(Number(slider.value) || 0);
    });

    body.addEventListener(
      'blur',
      (e) => {
        if (e.target && e.target.matches && e.target.matches('[data-drawer-slider]')) {
          this.isSeeking = false;
        }
      },
      true
    );
  }

  _groupTracks(tracks) {
    const groups = [];
    const map = new Map();
    for (const t of tracks) {
      const key = `${t.channel}::${t.groupId}`;
      if (!map.has(key)) {
        const grp = {
          key,
          channel: t.channel,
          groupId: t.groupId,
          groupName: t.groupName,
          tracks: [],
        };
        map.set(key, grp);
        groups.push(grp);
      }
      map.get(key).tracks.push(t);
    }
    return groups;
  }

  _formatScriptHtml(scriptText) {
    const raw = String(scriptText || '').trim();
    if (!raw) return '<p>暂无伴读口语讲义。</p>';
    const parts = raw
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    return parts.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  }

  renderDrawer() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('radio-drawer-body');
    if (!host) return;

    const scrollParent = host.closest('.af-drawer-body');
    const prevScrollTop = scrollParent ? scrollParent.scrollTop : 0;

    if (!RADIO_TRACKS.length) {
      host.innerHTML = `
        <div class="af-empty" style="padding:28px 16px;">
          数理随身听音频清单正在准备中，即将上线 40 讲数学史脉与核心专题播客解读。
        </div>
      `;
      return;
    }

    const ch = this.state.drawerChannel;
    const allStats = getChannelStats('all', this.state.completedIds);
    const hisStats = getChannelStats('history', this.state.completedIds);
    const topStats = getChannelStats('topics', this.state.completedIds);
    const curStats = ch === 'history' ? hisStats : ch === 'topics' ? topStats : allStats;

    const pct =
      allStats.count > 0 ? Math.round((allStats.listenedCount / allStats.count) * 100) : 0;

    const visibleTracks = getChannelTracks(ch);
    const activeTrack = getRadioTrack(this.state.activeTrackId) || visibleTracks[0] || RADIO_TRACKS[0];
    const isPlayingThis =
      Boolean(activeTrack) && this.state.activeTrackId === activeTrack.id && this.state.isPlaying;
    const isChannelPlaying =
      this.state.isPlaying &&
      activeTrack &&
      (ch === 'all' || activeTrack.channel === ch);

    const dur =
      activeTrack && this.state.activeTrackId === activeTrack.id
        ? this._effectiveDuration()
        : Number(activeTrack?.durationSec || 0);
    const cur =
      activeTrack && this.state.activeTrackId === activeTrack.id
        ? this.state.currentTime || 0
        : Number(this.positions[activeTrack?.id] || 0);

    const sleepTag = this._getSleepShortTag();
    const rateText = this._formatRateLabel(this.state.playbackRate);
    const groups = this._groupTracks(visibleTracks);

    const focusHtml = activeTrack
      ? `
        <section class="qf-focus-card" aria-label="正在播放焦点卡">
          <div class="qf-focus-head">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="qf-channel-pill ${activeTrack.channel === 'history' ? 'is-history' : 'is-topics'}">
                ${escapeHtml(getChannelDisplayName(activeTrack.channel))}
              </span>
              <span class="af-badge af-badge-mono">${escapeHtml(activeTrack.groupName)}${activeTrack.year ? ` · ${escapeHtml(activeTrack.year)}` : ''}</span>
            </div>
            <span class="af-badge ${isPlayingThis ? 'af-badge-accent' : ''}">
              ${isPlayingThis ? '● 正在播放' : this.state.completedIds.has(activeTrack.id) ? '✓ 已听完' : '待收听'}
            </span>
          </div>

          <div>
            <h3 class="qf-focus-title">${escapeHtml(activeTrack.title)}</h3>
            ${activeTrack.subtitle ? `<p class="qf-focus-sub">${escapeHtml(activeTrack.subtitle)}</p>` : ''}
          </div>

          <div class="qf-focus-player">
            <div class="qf-focus-slider-row">
              <span class="qf-focus-time" data-drawer-cur-time>${formatDuration(cur)}</span>
              <input
                type="range"
                class="qf-focus-range"
                data-drawer-slider
                min="0"
                max="${Math.max(1, Math.floor(dur))}"
                value="${Math.floor(cur)}"
                aria-label="当前音频进度"
              />
              <span class="qf-focus-time" style="text-align:right;" data-drawer-dur-time>${formatDuration(dur)}</span>
            </div>

            <div class="qf-focus-controls">
              <button type="button" class="qf-util-btn tabular-nums" data-focus-action="speed" title="切换播放倍速">
                ${rateText}
              </button>

              <div class="qf-focus-main-btns">
                <button type="button" class="qf-ctrl-btn" data-focus-action="prev" title="上一讲" aria-label="上一讲">
                  ${ICONS.prev}
                </button>
                <button type="button" class="qf-ctrl-btn" data-focus-action="back15" title="后退 15 秒" aria-label="后退 15 秒">
                  ${ICONS.back15}
                </button>
                <button type="button" class="qf-ctrl-btn qf-ctrl-btn-play" data-focus-action="toggle" title="播放 / 暂停" aria-label="播放或暂停">
                  ${isPlayingThis ? ICONS.pause : ICONS.play}
                </button>
                <button type="button" class="qf-ctrl-btn" data-focus-action="next" title="下一讲" aria-label="下一讲">
                  ${ICONS.next}
                </button>
              </div>

              <button type="button" class="qf-util-btn ${sleepTag ? 'is-active' : ''}" data-focus-action="sleep" title="定时关闭">
                ${ICONS.moon}
                <span>${sleepTag || '定时'}</span>
              </button>
            </div>
          </div>

          <div class="qf-insight-stack">
            ${
              activeTrack.hook
                ? `
              <div class="qf-insight-box is-hook">
                <span class="qf-insight-label">开场钩子 · HOOK</span>
                <div>${escapeHtml(activeTrack.hook)}</div>
              </div>
            `
                : ''
            }
            ${
              activeTrack.takeaway
                ? `
              <div class="qf-insight-box is-takeaway">
                <span class="qf-insight-label">第一性原理一句总结 · TAKEAWAY</span>
                <div>${escapeHtml(activeTrack.takeaway)}</div>
              </div>
            `
                : ''
            }
            ${
              activeTrack.thoughtQuestion
                ? `
              <div class="qf-insight-box is-question">
                <span class="qf-insight-label">走路脑内思考题 · REFLECT</span>
                <div>${escapeHtml(activeTrack.thoughtQuestion)}</div>
              </div>
            `
                : ''
            }
          </div>

          <div class="qf-focus-footer">
            <button type="button" class="af-btn af-btn-secondary af-btn-xs" data-focus-action="toggle-script">
              ${this.state.scriptExpanded ? '▲ 收起伴读口语讲义' : '📖 展开伴读口语讲义'}
            </button>
            <button type="button" class="af-btn af-btn-ghost af-btn-xs" data-focus-action="jump" data-track-id="${escapeHtml(activeTrack.id)}">
              ${activeTrack.targetView === 'history' ? '跳转数学史脉页 →' : '跳转知识体系专题页 →'}
            </button>
          </div>

          ${
            this.state.scriptExpanded
              ? `<div class="qf-script-panel" aria-label="伴读口语讲义">${this._formatScriptHtml(activeTrack.script)}</div>`
              : ''
          }
        </section>
      `
      : '';

    const playlistHtml = groups
      .map((grp) => {
        const grpDur = grp.tracks.reduce((s, t) => s + (Number(t.durationSec) || 0), 0);
        const rowsHtml = grp.tracks
          .map((t) => {
            const isActive = t.id === this.state.activeTrackId;
            const isPlay = isActive && this.state.isPlaying;
            const isDone = this.state.completedIds.has(t.id);
            const idxBadge = isPlay
              ? `<span class="qf-eq" aria-hidden="true"><i></i><i></i><i></i></span>`
              : isDone && !isActive
                ? '✓'
                : String(t.order || '').padStart(2, '0');
            return `
              <button type="button" class="qf-track-row ${isActive ? 'is-active' : ''} ${isDone ? 'is-listened' : ''}" data-radio-track="${escapeHtml(t.id)}">
                <span class="qf-track-index">${idxBadge}</span>
                <span class="qf-track-info">
                  <span class="qf-track-name">${escapeHtml(t.title)}</span>
                  <span class="qf-track-sub">${escapeHtml(t.year ? `${t.year} · ${t.subtitle || ''}` : t.subtitle || t.groupName)}</span>
                </span>
                <span class="qf-track-dur">${formatDuration(t.durationSec)}</span>
              </button>
            `;
          })
          .join('');

        return `
          <section class="qf-group-section">
            <div class="qf-group-head">
              <span class="qf-group-title">
                <span class="qf-channel-pill ${grp.channel === 'history' ? 'is-history' : 'is-topics'}" style="height:18px;font-size:10px;padding:0 6px;">
                  ${getChannelShortBadge(grp.channel)}
                </span>
                <span>${escapeHtml(grp.groupName)}</span>
              </span>
              <span class="qf-group-meta">${grp.tracks.length} 讲 · ${formatApproxMinutes(grpDur)}</span>
            </div>
            <div class="qf-track-list">${rowsHtml}</div>
          </section>
        `;
      })
      .join('');

    host.innerHTML = `
      <div class="qf-drawer-top-controls">
        <div class="qf-channel-tabs" role="tablist" aria-label="电台频道筛选">
          <button type="button" class="qf-channel-tab ${ch === 'all' ? 'active' : ''}" data-radio-tab="all" role="tab" aria-selected="${ch === 'all'}">
            <span>全部</span>
            <span class="qf-channel-tab-count">(${allStats.count})</span>
          </button>
          <button type="button" class="qf-channel-tab ${ch === 'history' ? 'active' : ''}" data-radio-tab="history" role="tab" aria-selected="${ch === 'history'}">
            <span>数学史脉</span>
            <span class="qf-channel-tab-count">(${hisStats.count})</span>
          </button>
          <button type="button" class="qf-channel-tab ${ch === 'topics' ? 'active' : ''}" data-radio-tab="topics" role="tab" aria-selected="${ch === 'topics'}">
            <span>核心专题</span>
            <span class="qf-channel-tab-count">(${topStats.count})</span>
          </button>
        </div>

        <div class="qf-drawer-action-row">
          <button type="button" class="af-btn af-btn-primary af-btn-sm" data-radio-play-channel="${escapeHtml(ch)}">
            ${isChannelPlaying ? '⏸ 暂停当前连播' : `▶ 连续播放本频道 (${curStats.count} 讲)`}
          </button>

          <button type="button" class="qf-autonext-toggle ${this.state.autoPlayNext ? 'is-on' : ''}" data-radio-autonext aria-pressed="${this.state.autoPlayNext}">
            <span class="qf-switch-pill" aria-hidden="true"></span>
            <span>自动连播</span>
          </button>
        </div>

        <div class="qf-progress-strip">
          <div class="qf-progress-meta">
            <span>已听 <strong style="color:var(--af-ink);">${allStats.listenedCount} / ${allStats.count}</strong> 讲 · 共约 ${allStats.totalApproxMin} 分钟</span>
            <span>${pct}%</span>
          </div>
          <div class="qf-progress-track">
            <div class="qf-progress-fill" style="width:${pct}%;"></div>
          </div>
        </div>
      </div>

      ${focusHtml}

      <div class="qf-playlist" aria-label="节目单">
        ${playlistHtml}
      </div>
    `;

    if (scrollParent && prevScrollTop > 0) {
      scrollParent.scrollTop = prevScrollTop;
    }
  }
}

export const radioPlayer = new RadioPlayerEngine();
export { RADIO_TRACKS, RADIO_CHANNELS, RADIO_BY_ID, RADIO_META };
