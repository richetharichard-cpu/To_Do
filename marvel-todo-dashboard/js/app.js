(function () {
  'use strict';

  const STORAGE_KEY = 'stark_mission_control_missions_v1';
  const SETTINGS_KEY = 'stark_mission_control_settings_v1';

  const DATA = window.MARVEL_DATA;
  const CHARTS = window.MARVEL_CHARTS;

  const state = {
    missions: [],
    view: 'missions',
    statusFilter: 'all',
    divisionFilter: 'all',
    priorityFilter: 'all',
    sortBy: 'newest',
    searchQuery: '',
    dashboardDays: 7,
    logRange: 'all',
    logSearch: '',
    settings: {
      theme: 'stark',
      sound: true
    },
    modalSubtasks: [],
    pendingConfirmAction: null,
    lastDeleted: null
  };

  let audioCtx = null;

  function playHudTone(type) {
    if (!state.settings.sound) return;
    try {
      const AudioContextRef = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextRef) return;
      if (!audioCtx) {
        audioCtx = new AudioContextRef();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'complete') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.23);
      } else if (type === 'add') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.1);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch (_err) {
      // Ignore audio restrictions silently
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function localDateKey(dateInput) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function todayDateKey() {
    return localDateKey(new Date());
  }

  function isOverdue(mission) {
    if (mission.completed || !mission.dueDate) return false;
    return mission.dueDate < todayDateKey();
  }

  function isDueToday(mission) {
    if (!mission.dueDate) return false;
    return mission.dueDate === todayDateKey();
  }

  function formatDueDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function formatCompletedTimestamp(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    const key = localDateKey(d);
    const today = todayDateKey();
    const timeStr = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    if (key === today) {
      return 'Today, ' + timeStr;
    }
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' • ' + timeStr;
  }

  function getMissionXp(mission) {
    const pri = DATA.PRIORITIES[mission.priority] || DATA.PRIORITIES.standard;
    return pri.xp;
  }

  function loadState() {
    try {
      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        const parsedSettings = JSON.parse(rawSettings);
        if (parsedSettings && typeof parsedSettings === 'object') {
          state.settings.theme = parsedSettings.theme || 'stark';
          state.settings.sound = parsedSettings.sound !== false;
        }
      }
    } catch (_err) {
      // ignore
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.missions = parsed;
          return;
        }
      }
    } catch (_err) {
      // ignore
    }
    state.missions = DATA.createSeedMissions();
    saveMissions();
  }

  function saveMissions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.missions));
    } catch (_err) {
      // ignore storage quota issues
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    } catch (_err) {
      // ignore
    }
  }

  function applyTheme(theme) {
    state.settings.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const select = document.getElementById('themeSelect');
    if (select) select.value = theme;
    saveSettings();
  }

  function applySoundUI() {
    const btn = document.getElementById('soundToggleBtn');
    const iconOn = document.getElementById('soundIconOn');
    const iconOff = document.getElementById('soundIconOff');
    if (!btn || !iconOn || !iconOff) return;
    btn.setAttribute('aria-pressed', String(state.settings.sound));
    if (state.settings.sound) {
      iconOn.classList.remove('hidden');
      iconOff.classList.add('hidden');
    } else {
      iconOn.classList.add('hidden');
      iconOff.classList.remove('hidden');
    }
  }

  function computeMetrics() {
    const total = state.missions.length;
    const completedMissions = state.missions.filter(function (m) { return m.completed; });
    const activeMissions = state.missions.filter(function (m) { return !m.completed; });
    const overdueMissions = activeMissions.filter(isOverdue);

    const completedCount = completedMissions.length;
    const activeCount = activeMissions.length;
    const completionRate = total > 0 ? Math.round((completedCount / total) * 100) : 0;

    let totalXp = 0;
    const dayCounts = {};
    const dayXp = {};
    const divisionCompleted = {};
    Object.keys(DATA.DIVISIONS).forEach(function (k) { divisionCompleted[k] = 0; });

    const threatStats = {
      omega: { completed: 0, total: 0 },
      alpha: { completed: 0, total: 0 },
      beta: { completed: 0, total: 0 },
      standard: { completed: 0, total: 0 }
    };

    state.missions.forEach(function (m) {
      if (threatStats[m.priority]) {
        threatStats[m.priority].total += 1;
        if (m.completed) {
          threatStats[m.priority].completed += 1;
        }
      }
      if (m.completed) {
        const xp = getMissionXp(m);
        totalXp += xp;
        if (divisionCompleted[m.division] !== undefined) {
          divisionCompleted[m.division] += 1;
        }
        const compKey = localDateKey(m.completedAt || m.createdAt);
        dayCounts[compKey] = (dayCounts[compKey] || 0) + 1;
        dayXp[compKey] = (dayXp[compKey] || 0) + xp;
      }
    });

    // Streak calculation (consecutive days ending today or yesterday)
    let currentStreak = 0;
    const cursor = new Date();
    const todayKey = localDateKey(cursor);
    if (!dayCounts[todayKey]) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (dayCounts[localDateKey(cursor)] > 0) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Best streak across all recorded completion days
    const sortedKeys = Object.keys(dayCounts).sort();
    let bestStreak = 0;
    let running = 0;
    let prevDate = null;
    sortedKeys.forEach(function (key) {
      const parts = key.split('-');
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (prevDate) {
        const diffDays = Math.round((d - prevDate) / 86400000);
        running = diffDays === 1 ? running + 1 : 1;
      } else {
        running = 1;
      }
      if (running > bestStreak) bestStreak = running;
      prevDate = d;
    });

    // Rank progression
    let currentRank = DATA.RANKS[0];
    let nextRank = null;
    for (let i = 0; i < DATA.RANKS.length; i++) {
      if (totalXp >= DATA.RANKS[i].minXp) {
        currentRank = DATA.RANKS[i];
        nextRank = DATA.RANKS[i + 1] || null;
      }
    }

    const todayCompleted = dayCounts[todayKey] || 0;

    return {
      total: total,
      completedCount: completedCount,
      activeCount: activeCount,
      overdueCount: overdueMissions.length,
      completionRate: completionRate,
      totalXp: totalXp,
      currentRank: currentRank,
      nextRank: nextRank,
      currentStreak: currentStreak,
      bestStreak: bestStreak,
      todayCompleted: todayCompleted,
      dayCounts: dayCounts,
      dayXp: dayXp,
      divisionCompleted: divisionCompleted,
      threatStats: threatStats,
      completedMissions: completedMissions
    };
  }

  function renderHeaderAndSummary(metrics) {
    // Rank widget
    const rankBadge = document.getElementById('rankBadge');
    const rankXpText = document.getElementById('rankXpText');
    const rankBarFill = document.getElementById('rankBarFill');
    if (rankBadge && rankXpText && rankBarFill) {
      rankBadge.textContent = 'LVL ' + metrics.currentRank.level + ' • ' + metrics.currentRank.title;
      if (metrics.nextRank) {
        const span = metrics.nextRank.minXp - metrics.currentRank.minXp;
        const progress = metrics.totalXp - metrics.currentRank.minXp;
        const pct = Math.max(0, Math.min(100, Math.round((progress / span) * 100)));
        rankXpText.textContent = metrics.totalXp + ' / ' + metrics.nextRank.minXp + ' XP';
        rankBarFill.style.width = pct + '%';
      } else {
        rankXpText.textContent = metrics.totalXp + ' XP (MAX)';
        rankBarFill.style.width = '100%';
      }
    }

    // Nav counts & telemetry strip
    document.getElementById('navActiveCount').textContent = metrics.activeCount;
    document.getElementById('navCompletedCount').textContent = metrics.completedCount;
    document.getElementById('stripActive').textContent = metrics.activeCount;
    document.getElementById('stripCompleted').textContent = metrics.completedCount;
    document.getElementById('stripRate').textContent = metrics.completionRate + '%';
    document.getElementById('stripStreak').textContent = metrics.currentStreak + 'd';

    // Filter pill counts
    document.getElementById('countAll').textContent = metrics.total;
    document.getElementById('countActive').textContent = metrics.activeCount;
    document.getElementById('countCompleted').textContent = metrics.completedCount;
    document.getElementById('countOverdue').textContent = metrics.overdueCount;
  }

  function getFilteredMissions() {
    const q = state.searchQuery.trim().toLowerCase();
    const list = state.missions.filter(function (m) {
      if (state.statusFilter === 'active' && m.completed) return false;
      if (state.statusFilter === 'completed' && !m.completed) return false;
      if (state.statusFilter === 'overdue' && !isOverdue(m)) return false;
      if (state.divisionFilter !== 'all' && m.division !== state.divisionFilter) return false;
      if (state.priorityFilter !== 'all' && m.priority !== state.priorityFilter) return false;

      if (q) {
        const divMeta = DATA.DIVISIONS[m.division];
        const hay = [
          m.title,
          m.description || '',
          divMeta ? divMeta.label : '',
          m.priority
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort(function (a, b) {
      if (state.sortBy === 'priority') {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const wa = (DATA.PRIORITIES[a.priority] || DATA.PRIORITIES.standard).weight;
        const wb = (DATA.PRIORITIES[b.priority] || DATA.PRIORITIES.standard).weight;
        if (wb !== wa) return wb - wa;
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (state.sortBy === 'dueDate') {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (state.sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      // newest
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return list;
  }

  function renderMissionList() {
    const container = document.getElementById('missionListContainer');
    const emptyState = document.getElementById('emptyMissionsState');
    const visibleLabel = document.getElementById('visibleCountLabel');
    const filtered = getFilteredMissions();

    visibleLabel.textContent = 'Showing ' + filtered.length + ' of ' + state.missions.length + ' missions';

    if (filtered.length === 0) {
      container.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    container.innerHTML = filtered
      .map(function (m) {
        const divMeta = DATA.DIVISIONS[m.division] || DATA.DIVISIONS.stark;
        const priMeta = DATA.PRIORITIES[m.priority] || DATA.PRIORITIES.standard;
        const overdue = isOverdue(m);
        const dueToday = isDueToday(m);

        let dueBadge = '';
        if (m.dueDate) {
          const dueClass = overdue ? 'overdue' : (dueToday && !m.completed ? 'today' : '');
          const duePrefix = overdue ? 'OVERDUE • ' : (dueToday && !m.completed ? 'TODAY • ' : 'DUE • ');
          dueBadge = '<span class="badge badge-due ' + dueClass + '">' + duePrefix + formatDueDate(m.dueDate) + '</span>';
        }

        const completedBadge = m.completed && m.completedAt
          ? '<span class="badge badge-completed-at">DONE • ' + escapeHtml(formatCompletedTimestamp(m.completedAt)) + '</span>'
          : '';

        let subtasksHtml = '';
        if (m.subtasks && m.subtasks.length > 0) {
          const doneCount = m.subtasks.filter(function (s) { return s.done; }).length;
          const pct = Math.round((doneCount / m.subtasks.length) * 100);
          subtasksHtml =
            '<div class="subtasks-box">' +
            '<div class="subtasks-progress-row">' +
            '<span>CHECKPOINTS: ' + doneCount + '/' + m.subtasks.length + '</span>' +
            '<div class="subtask-bar-track"><div class="subtask-bar-fill" style="width:' + pct + '%"></div></div>' +
            '</div>' +
            '<div class="subtasks-inline-list">' +
            m.subtasks.map(function (st) {
              return (
                '<label class="subtask-item ' + (st.done ? 'done' : '') + '">' +
                '<input type="checkbox" data-action="toggle-subtask" data-id="' + escapeHtml(m.id) + '" data-subid="' + escapeHtml(st.id) + '" ' + (st.done ? 'checked' : '') + ' />' +
                '<span>' + escapeHtml(st.text) + '</span>' +
                '</label>'
              );
            }).join('') +
            '</div>' +
            '</div>';
        }

        return (
          '<article class="mission-card priority-' + escapeHtml(m.priority) + (m.completed ? ' completed' : '') + '" data-id="' + escapeHtml(m.id) + '">' +
          '<button type="button" class="arc-check-btn" data-action="toggle-mission" data-id="' + escapeHtml(m.id) + '" aria-label="' + (m.completed ? 'Mark mission active' : 'Mark mission completed') + '">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' +
          '</button>' +
          '<div class="mission-body">' +
          '<div class="mission-top-row">' +
          '<h3 class="mission-title">' + escapeHtml(m.title) + '</h3>' +
          '</div>' +
          (m.description ? '<p class="mission-desc">' + escapeHtml(m.description) + '</p>' : '') +
          '<div class="mission-badges">' +
          '<span class="badge" style="color:' + divMeta.color + ';border-color:' + divMeta.color + '44">' + divMeta.svg + '<span>' + escapeHtml(divMeta.short) + '</span></span>' +
          '<span class="badge badge-threat-' + escapeHtml(m.priority) + '">' + escapeHtml(priMeta.label.toUpperCase()) + '</span>' +
          '<span class="badge badge-xp">+' + priMeta.xp + ' XP</span>' +
          dueBadge +
          completedBadge +
          '</div>' +
          subtasksHtml +
          '</div>' +
          '<div class="mission-actions">' +
          '<button type="button" class="action-mini-btn" data-action="edit-mission" data-id="' + escapeHtml(m.id) + '" title="Edit Mission" aria-label="Edit Mission">' +
          '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>' +
          '</button>' +
          '<button type="button" class="action-mini-btn delete" data-action="delete-mission" data-id="' + escapeHtml(m.id) + '" title="Delete Mission" aria-label="Delete Mission">' +
          '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>' +
          '</button>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  function buildDaySeries(numDays, dayCounts, dayXp) {
    const result = [];
    for (let i = numDays - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = localDateKey(d);
      result.push({
        key: key,
        dayNum: d.getDate(),
        shortLabel: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        fullLabel: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
        count: dayCounts[key] || 0,
        xp: dayXp[key] || 0
      });
    }
    return result;
  }

  function renderDashboard(metrics) {
    const tooltipEl = document.getElementById('chartTooltip');

    // KPI Cards
    document.getElementById('kpiTotalCompleted').textContent = metrics.completedCount;
    document.getElementById('kpiTotalOutOf').textContent = 'of ' + metrics.total + ' total missions';
    document.getElementById('kpiTodayDelta').textContent = '+' + metrics.todayCompleted + ' today';
    document.getElementById('kpiCompletionRate').textContent = metrics.completionRate + '%';
    document.getElementById('kpiPendingLeft').textContent = metrics.activeCount + ' active';
    CHARTS.renderRateRing(document.getElementById('kpiRateRing'), metrics.completionRate);

    document.getElementById('kpiCurrentStreak').textContent =
      metrics.currentStreak + (metrics.currentStreak === 1 ? ' Day' : ' Days');
    document.getElementById('kpiBestStreak').textContent = 'Best: ' + metrics.bestStreak + 'd';
    document.getElementById('kpiStreakNote').textContent =
      metrics.todayCompleted > 0
        ? 'Today logged — streak secured!'
        : 'Complete a mission today to extend';

    document.getElementById('kpiTotalXp').textContent = metrics.totalXp + ' XP';
    document.getElementById('kpiRankTitle').textContent = metrics.currentRank.title;
    document.getElementById('kpiNextRankNote').textContent = metrics.nextRank
      ? (metrics.nextRank.minXp - metrics.totalXp) + ' XP to ' + metrics.nextRank.title
      : 'Maximum Avenger Clearance';

    // Daily Activity Chart
    document.getElementById('dailyChartSubtitle').textContent =
      'Completed missions & XP earned over the last ' + state.dashboardDays + ' days';
    const dailySeries = buildDaySeries(state.dashboardDays, metrics.dayCounts, metrics.dayXp);
    CHARTS.renderDailyBarChart(document.getElementById('dailyActivityChart'), dailySeries, tooltipEl);

    // Division Donut
    CHARTS.renderDivisionDonut(
      document.getElementById('divisionDonutChart'),
      document.getElementById('divisionDonutLegend'),
      metrics.divisionCompleted,
      DATA.DIVISIONS,
      tooltipEl
    );

    // Threat Level Clearance
    CHARTS.renderThreatBars(
      document.getElementById('threatBreakdownChart'),
      metrics.threatStats,
      DATA.PRIORITIES
    );

    // 30-Day Heatmap
    const heatmapSeries = buildDaySeries(30, metrics.dayCounts, metrics.dayXp);
    CHARTS.renderHeatmap(document.getElementById('activityHeatmap'), heatmapSeries, tooltipEl);

    // Completed Activity Log
    renderCompletedLog(metrics.completedMissions);
  }

  function renderCompletedLog(completedMissions) {
    const container = document.getElementById('completedActivityLog');
    const todayKey = todayDateKey();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const q = state.logSearch.trim().toLowerCase();

    const filtered = completedMissions
      .filter(function (m) {
        const compDate = new Date(m.completedAt || m.createdAt);
        if (state.logRange === 'today' && localDateKey(compDate) !== todayKey) return false;
        if (state.logRange === 'week' && compDate < sevenDaysAgo) return false;
        if (q) {
          const divMeta = DATA.DIVISIONS[m.division];
          const text = (m.title + ' ' + (divMeta ? divMeta.label : '') + ' ' + m.priority).toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort(function (a, b) {
        return new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt);
      });

    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="log-empty">No completed activity recorded for this filter yet. Complete missions on the Mission Board to populate your telemetry log.</div>';
      return;
    }

    container.innerHTML = filtered
      .map(function (m) {
        const divMeta = DATA.DIVISIONS[m.division] || DATA.DIVISIONS.stark;
        const priMeta = DATA.PRIORITIES[m.priority] || DATA.PRIORITIES.standard;
        return (
          '<div class="activity-log-item">' +
          '<div class="log-item-left">' +
          '<div class="log-check-badge">' +
          '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"></polyline></svg>' +
          '</div>' +
          '<div class="log-item-info">' +
          '<div class="log-item-title">' + escapeHtml(m.title) + '</div>' +
          '<div class="log-item-meta">' +
          '<span style="color:' + divMeta.color + '">' + escapeHtml(divMeta.short) + '</span>' +
          '<span>•</span>' +
          '<span>' + escapeHtml(priMeta.label) + ' Threat</span>' +
          '<span>•</span>' +
          '<span>Completed ' + escapeHtml(formatCompletedTimestamp(m.completedAt || m.createdAt)) + '</span>' +
          '</div>' +
          '</div>' +
          '</div>' +
          '<div class="log-item-right">' +
          '<span class="badge badge-xp">+' + priMeta.xp + ' XP</span>' +
          '<button type="button" class="btn btn-ghost compact-reopen" data-action="reopen-mission" data-id="' + escapeHtml(m.id) + '" style="padding:5px 10px;font-size:0.78rem">Reopen</button>' +
          '</div>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderAll() {
    const metrics = computeMetrics();
    renderHeaderAndSummary(metrics);
    renderMissionList();
    renderDashboard(metrics);
  }

  function switchView(viewName) {
    state.view = viewName;
    const missionsEl = document.getElementById('view-missions');
    const dashboardEl = document.getElementById('view-dashboard');
    const tabMissions = document.getElementById('tabMissions');
    const tabDashboard = document.getElementById('tabDashboard');

    if (viewName === 'dashboard') {
      missionsEl.classList.add('hidden');
      missionsEl.classList.remove('active');
      dashboardEl.classList.remove('hidden');
      dashboardEl.classList.add('active');
      tabMissions.classList.remove('active');
      tabMissions.setAttribute('aria-selected', 'false');
      tabDashboard.classList.add('active');
      tabDashboard.setAttribute('aria-selected', 'true');
      renderDashboard(computeMetrics());
    } else {
      dashboardEl.classList.add('hidden');
      dashboardEl.classList.remove('active');
      missionsEl.classList.remove('hidden');
      missionsEl.classList.add('active');
      tabDashboard.classList.remove('active');
      tabDashboard.setAttribute('aria-selected', 'false');
      tabMissions.classList.add('active');
      tabMissions.setAttribute('aria-selected', 'true');
    }
  }

  function showToast(message, options) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    if (options && typeof options.onUndo === 'function') {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo';
      undoBtn.textContent = 'Undo';
      undoBtn.addEventListener('click', function () {
        options.onUndo();
        toast.remove();
      });
      toast.appendChild(undoBtn);
    }

    container.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) toast.remove();
    }, 4500);
  }

  // Mission Operations
  function createMission(payload) {
    const mission = {
      id: 'msn-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      division: payload.division || 'stark',
      priority: payload.priority || 'alpha',
      dueDate: payload.dueDate || '',
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
      subtasks: Array.isArray(payload.subtasks) ? payload.subtasks : []
    };
    state.missions.unshift(mission);
    saveMissions();
    playHudTone('add');
    renderAll();
    showToast('Mission deployed: ' + mission.title);
  }

  function toggleMission(id) {
    const m = state.missions.find(function (item) { return item.id === id; });
    if (!m) return;
    m.completed = !m.completed;
    m.completedAt = m.completed ? new Date().toISOString() : null;
    saveMissions();
    if (m.completed) {
      playHudTone('complete');
      showToast('Mission accomplished! +' + getMissionXp(m) + ' XP');
    } else {
      playHudTone('click');
      showToast('Mission reopened: ' + m.title);
    }
    renderAll();
  }

  function toggleSubtask(missionId, subId) {
    const m = state.missions.find(function (item) { return item.id === missionId; });
    if (!m || !m.subtasks) return;
    const st = m.subtasks.find(function (s) { return s.id === subId; });
    if (!st) return;
    st.done = !st.done;
    saveMissions();
    playHudTone('click');
    renderAll();
  }

  function deleteMission(id) {
    const idx = state.missions.findIndex(function (item) { return item.id === id; });
    if (idx === -1) return;
    const removed = state.missions.splice(idx, 1)[0];
    state.lastDeleted = { mission: removed, index: idx };
    saveMissions();
    playHudTone('click');
    renderAll();

    showToast('Mission deleted: ' + removed.title, {
      onUndo: function () {
        if (!state.lastDeleted) return;
        state.missions.splice(state.lastDeleted.index, 0, state.lastDeleted.mission);
        state.lastDeleted = null;
        saveMissions();
        renderAll();
      }
    });
  }

  // Modal Handling
  function renderModalSubtasks() {
    const list = document.getElementById('modalSubtaskList');
    list.innerHTML = state.modalSubtasks
      .map(function (st, idx) {
        return (
          '<li class="modal-subtask-item">' +
          '<span>' + escapeHtml(st.text) + '</span>' +
          '<button type="button" class="modal-subtask-remove" data-sub-idx="' + idx + '" aria-label="Remove checkpoint">&times;</button>' +
          '</li>'
        );
      })
      .join('');
  }

  function openMissionModal(mission) {
    const modal = document.getElementById('missionModal');
    const titleEl = document.getElementById('missionModalTitle');
    const saveBtn = document.getElementById('saveMissionBtn');

    if (mission) {
      titleEl.textContent = 'Update Mission Directive';
      saveBtn.textContent = 'Save Changes';
      document.getElementById('modalMissionId').value = mission.id;
      document.getElementById('modalTitle').value = mission.title;
      document.getElementById('modalDescription').value = mission.description || '';
      document.getElementById('modalDivision').value = mission.division;
      document.getElementById('modalPriority').value = mission.priority;
      document.getElementById('modalDueDate').value = mission.dueDate || '';
      state.modalSubtasks = (mission.subtasks || []).map(function (s) {
        return { id: s.id, text: s.text, done: Boolean(s.done) };
      });
    } else {
      titleEl.textContent = 'Deploy New Mission';
      saveBtn.textContent = 'Deploy Mission';
      document.getElementById('modalMissionId').value = '';
      document.getElementById('modalTitle').value = '';
      document.getElementById('modalDescription').value = '';
      document.getElementById('modalDivision').value = 'stark';
      document.getElementById('modalPriority').value = 'alpha';
      document.getElementById('modalDueDate').value = DATA.dateInputOffset(1);
      state.modalSubtasks = [];
    }

    document.getElementById('modalSubtaskInput').value = '';
    renderModalSubtasks();
    modal.classList.remove('hidden');
    document.getElementById('modalTitle').focus();
  }

  function closeMissionModal() {
    document.getElementById('missionModal').classList.add('hidden');
  }

  function openConfirmModal(title, message, onConfirm) {
    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalMessage').textContent = message;
    state.pendingConfirmAction = onConfirm;
    document.getElementById('confirmModal').classList.remove('hidden');
  }

  function closeConfirmModal() {
    state.pendingConfirmAction = null;
    document.getElementById('confirmModal').classList.add('hidden');
  }

  function updateClock() {
    const el = document.getElementById('liveClock');
    if (!el) return;
    const now = new Date();
    el.textContent =
      'J.A.R.V.I.S. ONLINE • ' +
      now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function bindEvents() {
    // Nav tabs & jump button
    document.getElementById('tabMissions').addEventListener('click', function () {
      switchView('missions');
    });
    document.getElementById('tabDashboard').addEventListener('click', function () {
      switchView('dashboard');
    });
    document.getElementById('jumpDashboardBtn').addEventListener('click', function () {
      switchView('dashboard');
    });

    // Theme & Sound
    document.getElementById('themeSelect').addEventListener('change', function (e) {
      applyTheme(e.target.value);
    });
    document.getElementById('soundToggleBtn').addEventListener('click', function () {
      state.settings.sound = !state.settings.sound;
      saveSettings();
      applySoundUI();
      if (state.settings.sound) playHudTone('add');
    });

    // Quick add form
    document.getElementById('quickAddForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const input = document.getElementById('quickTitleInput');
      const title = input.value.trim();
      if (!title) return;
      createMission({
        title: title,
        division: document.getElementById('quickDivisionSelect').value,
        priority: document.getElementById('quickPrioritySelect').value,
        dueDate: document.getElementById('quickDueDateInput').value
      });
      input.value = '';
    });

    // Filters & sorting
    document.querySelectorAll('.filter-pill').forEach(function (pill) {
      pill.addEventListener('click', function () {
        document.querySelectorAll('.filter-pill').forEach(function (p) { p.classList.remove('active'); });
        pill.classList.add('active');
        state.statusFilter = pill.getAttribute('data-status');
        renderMissionList();
      });
    });

    document.getElementById('searchInput').addEventListener('input', function (e) {
      state.searchQuery = e.target.value;
      renderMissionList();
    });
    document.getElementById('filterDivisionSelect').addEventListener('change', function (e) {
      state.divisionFilter = e.target.value;
      renderMissionList();
    });
    document.getElementById('filterPrioritySelect').addEventListener('change', function (e) {
      state.priorityFilter = e.target.value;
      renderMissionList();
    });
    document.getElementById('sortSelect').addEventListener('change', function (e) {
      state.sortBy = e.target.value;
      renderMissionList();
    });

    document.getElementById('resetFiltersBtn').addEventListener('click', function () {
      state.statusFilter = 'all';
      state.divisionFilter = 'all';
      state.priorityFilter = 'all';
      state.searchQuery = '';
      document.getElementById('searchInput').value = '';
      document.getElementById('filterDivisionSelect').value = 'all';
      document.getElementById('filterPrioritySelect').value = 'all';
      document.querySelectorAll('.filter-pill').forEach(function (p) {
        p.classList.toggle('active', p.getAttribute('data-status') === 'all');
      });
      renderMissionList();
    });

    // Mission list delegation
    document.getElementById('missionListContainer').addEventListener('click', function (e) {
      const targetBtn = e.target.closest('[data-action]');
      if (!targetBtn) return;
      const action = targetBtn.getAttribute('data-action');
      const id = targetBtn.getAttribute('data-id');

      if (action === 'toggle-mission') {
        toggleMission(id);
      } else if (action === 'edit-mission') {
        const m = state.missions.find(function (item) { return item.id === id; });
        if (m) openMissionModal(m);
      } else if (action === 'delete-mission') {
        deleteMission(id);
      }
    });

    document.getElementById('missionListContainer').addEventListener('change', function (e) {
      const cb = e.target;
      if (cb.getAttribute('data-action') === 'toggle-subtask') {
        toggleSubtask(cb.getAttribute('data-id'), cb.getAttribute('data-subid'));
      }
    });

    // Dashboard range & log controls
    document.querySelectorAll('.range-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.range-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.dashboardDays = Number(btn.getAttribute('data-days')) || 7;
        renderDashboard(computeMetrics());
      });
    });

    document.querySelectorAll('.log-filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.log-filter-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.logRange = btn.getAttribute('data-log-range');
        renderCompletedLog(computeMetrics().completedMissions);
      });
    });

    document.getElementById('logSearchInput').addEventListener('input', function (e) {
      state.logSearch = e.target.value;
      renderCompletedLog(computeMetrics().completedMissions);
    });

    document.getElementById('completedActivityLog').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action="reopen-mission"]');
      if (!btn) return;
      toggleMission(btn.getAttribute('data-id'));
    });

    // New/Edit Modal controls
    document.getElementById('openNewMissionBtn').addEventListener('click', function () {
      openMissionModal(null);
    });
    document.getElementById('emptyNewMissionBtn').addEventListener('click', function () {
      openMissionModal(null);
    });
    document.getElementById('closeMissionModalBtn').addEventListener('click', closeMissionModal);
    document.getElementById('cancelMissionModalBtn').addEventListener('click', closeMissionModal);

    document.getElementById('addModalSubtaskBtn').addEventListener('click', function () {
      const input = document.getElementById('modalSubtaskInput');
      const text = input.value.trim();
      if (!text) return;
      state.modalSubtasks.push({
        id: 'st-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        text: text,
        done: false
      });
      input.value = '';
      renderModalSubtasks();
    });

    document.getElementById('modalSubtaskInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('addModalSubtaskBtn').click();
      }
    });

    document.getElementById('modalSubtaskList').addEventListener('click', function (e) {
      const btn = e.target.closest('.modal-subtask-remove');
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-sub-idx'));
      state.modalSubtasks.splice(idx, 1);
      renderModalSubtasks();
    });

    document.getElementById('missionModalForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const id = document.getElementById('modalMissionId').value;
      const title = document.getElementById('modalTitle').value.trim();
      if (!title) return;

      const payload = {
        title: title,
        description: document.getElementById('modalDescription').value.trim(),
        division: document.getElementById('modalDivision').value,
        priority: document.getElementById('modalPriority').value,
        dueDate: document.getElementById('modalDueDate').value,
        subtasks: state.modalSubtasks.slice()
      };

      if (id) {
        const existing = state.missions.find(function (m) { return m.id === id; });
        if (existing) {
          existing.title = payload.title;
          existing.description = payload.description;
          existing.division = payload.division;
          existing.priority = payload.priority;
          existing.dueDate = payload.dueDate;
          existing.subtasks = payload.subtasks;
          saveMissions();
          renderAll();
          showToast('Mission updated: ' + existing.title);
        }
      } else {
        createMission(payload);
      }
      closeMissionModal();
    });

    // Footer utilities
    document.getElementById('clearCompletedBtn').addEventListener('click', function () {
      const completedCount = state.missions.filter(function (m) { return m.completed; }).length;
      if (completedCount === 0) {
        showToast('No completed missions to clear.');
        return;
      }
      openConfirmModal(
        'Clear Completed Missions',
        'Remove ' + completedCount + ' completed mission(s) from your board and telemetry history?',
        function () {
          state.missions = state.missions.filter(function (m) { return !m.completed; });
          saveMissions();
          renderAll();
          showToast('Cleared ' + completedCount + ' completed mission(s).');
        }
      );
    });

    document.getElementById('resetDemoBtn').addEventListener('click', function () {
      openConfirmModal(
        'Load Avengers Demo Missions',
        'Replace your current mission list with the default Marvel demo missions and 10-day activity telemetry?',
        function () {
          state.missions = DATA.createSeedMissions();
          saveMissions();
          renderAll();
          showToast('Avengers demo missions restored.');
        }
      );
    });

    document.getElementById('exportJsonBtn').addEventListener('click', function () {
      const blob = new Blob([JSON.stringify(state.missions, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stark-missions-' + todayDateKey() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Mission telemetry exported to JSON.');
    });

    document.getElementById('importJsonInput').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (evt) {
        try {
          const parsed = JSON.parse(evt.target.result);
          if (!Array.isArray(parsed)) throw new Error('Invalid format');
          state.missions = parsed.filter(function (item) {
            return item && typeof item.title === 'string';
          });
          saveMissions();
          renderAll();
          showToast('Imported ' + state.missions.length + ' mission(s).');
        } catch (_err) {
          showToast('Import failed: invalid mission JSON file.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Confirm modal actions
    document.getElementById('closeConfirmModalBtn').addEventListener('click', closeConfirmModal);
    document.getElementById('cancelConfirmBtn').addEventListener('click', closeConfirmModal);
    document.getElementById('acceptConfirmBtn').addEventListener('click', function () {
      const fn = state.pendingConfirmAction;
      closeConfirmModal();
      if (typeof fn === 'function') fn();
    });

    // Escape closes modals
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeMissionModal();
        closeConfirmModal();
      }
    });
  }

  function init() {
    loadState();
    applyTheme(state.settings.theme);
    applySoundUI();
    document.getElementById('quickDueDateInput').value = DATA.dateInputOffset(0);
    bindEvents();
    updateClock();
    setInterval(updateClock, 1000);
    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
