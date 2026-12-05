(function (global) {
  'use strict';

  function showTooltip(tooltipEl, event, html) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = html;
    tooltipEl.classList.remove('hidden');
    const pad = 12;
    let x = event.clientX + pad;
    let y = event.clientY + pad;
    const rect = tooltipEl.getBoundingClientRect();
    if (x + rect.width > window.innerWidth - 10) {
      x = event.clientX - rect.width - pad;
    }
    if (y + rect.height > window.innerHeight - 10) {
      y = event.clientY - rect.height - pad;
    }
    tooltipEl.style.left = x + 'px';
    tooltipEl.style.top = y + 'px';
  }

  function hideTooltip(tooltipEl) {
    if (!tooltipEl) return;
    tooltipEl.classList.add('hidden');
  }

  function renderRateRing(container, pct) {
    if (!container) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const r = 21;
    const circ = 2 * Math.PI * r;
    const offset = circ - (clamped / 100) * circ;
    container.innerHTML =
      '<svg viewBox="0 0 54 54" width="54" height="54">' +
      '<circle cx="27" cy="27" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="5" />' +
      '<circle cx="27" cy="27" r="' + r + '" fill="none" stroke="var(--accent-primary)" stroke-width="5" ' +
      'stroke-linecap="round" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" ' +
      'transform="rotate(-90 27 27)" />' +
      '</svg>';
  }

  function renderDailyBarChart(container, daysData, tooltipEl) {
    if (!container) return;
    if (!daysData || !daysData.length) {
      container.innerHTML = '<div class="log-empty">No telemetry data available.</div>';
      return;
    }

    const width = Math.max(560, daysData.length * 42);
    const height = 240;
    const padLeft = 36;
    const padRight = 16;
    const padTop = 22;
    const padBottom = 38;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxCount = Math.max(3, ...daysData.map(function (d) { return d.count; }));
    const stepX = plotW / daysData.length;
    const barW = Math.min(34, Math.max(12, stepX * 0.56));

    const gridLines = [];
    const tickCount = 4;
    for (let i = 0; i <= tickCount; i++) {
      const val = Math.round((maxCount / tickCount) * i);
      const y = padTop + plotH - (val / maxCount) * plotH;
      gridLines.push(
        '<line x1="' + padLeft + '" y1="' + y.toFixed(1) + '" x2="' + (width - padRight) + '" y2="' + y.toFixed(1) + '" stroke="rgba(255,255,255,0.07)" stroke-dasharray="3 3" />' +
        '<text x="' + (padLeft - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" fill="#64748b" font-size="10" font-family="JetBrains Mono, monospace">' + val + '</text>'
      );
    }

    const bars = [];
    const trendPoints = [];
    daysData.forEach(function (d, idx) {
      const cx = padLeft + idx * stepX + stepX / 2;
      const barH = d.count === 0 ? 3 : Math.max(6, (d.count / maxCount) * plotH);
      const x = cx - barW / 2;
      const y = padTop + plotH - barH;
      const isZero = d.count === 0;
      const fill = isZero ? 'rgba(255,255,255,0.09)' : 'url(#starkBarGrad)';

      if (d.count > 0) {
        trendPoints.push(cx.toFixed(1) + ',' + y.toFixed(1));
      } else {
        trendPoints.push(cx.toFixed(1) + ',' + (padTop + plotH).toFixed(1));
      }

      const labelStep = daysData.length > 16 ? 3 : daysData.length > 10 ? 2 : 1;
      const showLabel = idx % labelStep === 0 || idx === daysData.length - 1;

      bars.push(
        '<g class="bar-group" data-idx="' + idx + '" style="cursor:pointer">' +
        '<rect x="' + (cx - stepX / 2).toFixed(1) + '" y="' + padTop + '" width="' + stepX.toFixed(1) + '" height="' + plotH + '" fill="transparent" />' +
        '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + barH.toFixed(1) + '" rx="4" fill="' + fill + '" />' +
        (d.count > 0
          ? '<text x="' + cx.toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="600" font-family="JetBrains Mono, monospace">' + d.count + '</text>'
          : '') +
        (showLabel
          ? '<text x="' + cx.toFixed(1) + '" y="' + (height - 14) + '" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">' + d.shortLabel + '</text>'
          : '') +
        '</g>'
      );
    });

    const trendSvg =
      '<polyline fill="none" stroke="var(--accent-gold)" stroke-width="2" stroke-opacity="0.7" points="' +
      trendPoints.join(' ') +
      '" />';

    container.innerHTML =
      '<svg viewBox="0 0 ' + width + ' ' + height + '" width="100%" style="min-width:520px;display:block">' +
      '<defs>' +
      '<linearGradient id="starkBarGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="var(--accent-primary)" stop-opacity="0.95" />' +
      '<stop offset="100%" stop-color="var(--accent-primary)" stop-opacity="0.28" />' +
      '</linearGradient>' +
      '</defs>' +
      gridLines.join('') +
      trendSvg +
      bars.join('') +
      '</svg>';

    const groups = container.querySelectorAll('.bar-group');
    groups.forEach(function (g) {
      g.addEventListener('mousemove', function (e) {
        const idx = Number(g.getAttribute('data-idx'));
        const item = daysData[idx];
        showTooltip(
          tooltipEl,
          e,
          '<strong>' + item.fullLabel + '</strong><br>' +
          item.count + ' mission' + (item.count === 1 ? '' : 's') + ' completed<br>' +
          '<span style="color:var(--accent-gold)">+' + item.xp + ' XP earned</span>'
        );
      });
      g.addEventListener('mouseleave', function () {
        hideTooltip(tooltipEl);
      });
    });
  }

  function renderDivisionDonut(donutEl, legendEl, divisionCounts, divisionsMeta, tooltipEl) {
    if (!donutEl || !legendEl) return;
    const entries = Object.keys(divisionsMeta)
      .map(function (key) {
        return {
          meta: divisionsMeta[key],
          count: divisionCounts[key] || 0
        };
      })
      .sort(function (a, b) { return b.count - a.count; });

    const total = entries.reduce(function (sum, item) { return sum + item.count; }, 0);
    const size = 176;
    const cx = 88;
    const cy = 88;
    const r = 64;
    const circ = 2 * Math.PI * r;

    if (total === 0) {
      donutEl.innerHTML =
        '<svg viewBox="0 0 ' + size + ' ' + size + '" width="176" height="176">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="20" />' +
        '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" fill="#94a3b8" font-size="13" font-family="Chakra Petch, sans-serif">0 DONE</text>' +
        '</svg>';
    } else {
      let acc = 0;
      const segments = entries
        .filter(function (e) { return e.count > 0; })
        .map(function (item) {
          const frac = item.count / total;
          const dash = frac * circ;
          const offset = -acc * circ;
          acc += frac;
          return (
            '<circle class="donut-seg" data-div="' + item.meta.id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' +
            'fill="none" stroke="' + item.meta.color + '" stroke-width="20" ' +
            'stroke-dasharray="' + dash.toFixed(2) + ' ' + circ.toFixed(2) + '" ' +
            'stroke-dashoffset="' + offset.toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')" style="cursor:pointer" />'
          );
        });

      donutEl.innerHTML =
        '<svg viewBox="0 0 ' + size + ' ' + size + '" width="176" height="176">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="20" />' +
        segments.join('') +
        '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" fill="var(--text-primary)" font-size="24" font-weight="700" font-family="Chakra Petch, sans-serif">' + total + '</text>' +
        '<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="JetBrains Mono, monospace">COMPLETED</text>' +
        '</svg>';

      donutEl.querySelectorAll('.donut-seg').forEach(function (seg) {
        seg.addEventListener('mousemove', function (e) {
          const divId = seg.getAttribute('data-div');
          const count = divisionCounts[divId] || 0;
          const pct = Math.round((count / total) * 100);
          showTooltip(
            tooltipEl,
            e,
            '<strong>' + divisionsMeta[divId].label + '</strong><br>' +
            count + ' completed (' + pct + '%)'
          );
        });
        seg.addEventListener('mouseleave', function () {
          hideTooltip(tooltipEl);
        });
      });
    }

    legendEl.innerHTML = entries
      .map(function (item) {
        const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
        return (
          '<div class="donut-legend-item">' +
          '<div class="donut-legend-left">' +
          '<span class="donut-swatch" style="background:' + item.meta.color + '"></span>' +
          '<span>' + item.meta.short + '</span>' +
          '</div>' +
          '<span class="donut-legend-val">' + item.count + ' (' + pct + '%)</span>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderThreatBars(container, threatStats, threatsMeta) {
    if (!container) return;
    const order = ['omega', 'alpha', 'beta', 'standard'];
    container.innerHTML = order
      .map(function (key) {
        const meta = threatsMeta[key];
        const stat = threatStats[key] || { completed: 0, total: 0 };
        const pct = stat.total > 0 ? Math.round((stat.completed / stat.total) * 100) : 0;
        return (
          '<div class="threat-row">' +
          '<div class="threat-row-top">' +
          '<span class="threat-row-label" style="color:' + meta.color + '">' + meta.fullLabel + '</span>' +
          '<span class="threat-row-stat">' + stat.completed + ' / ' + stat.total + ' cleared (' + pct + '%)</span>' +
          '</div>' +
          '<div class="threat-track">' +
          '<div class="threat-fill" style="width:' + pct + '%;background:' + meta.color + '"></div>' +
          '</div>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderHeatmap(container, heatmapDays, tooltipEl) {
    if (!container) return;
    container.innerHTML = heatmapDays
      .map(function (d, idx) {
        let lvl = 0;
        if (d.count >= 4) lvl = 4;
        else if (d.count === 3) lvl = 3;
        else if (d.count === 2) lvl = 2;
        else if (d.count === 1) lvl = 1;

        return (
          '<div class="heatmap-tile lvl-' + lvl + '" data-idx="' + idx + '">' +
          '<span>' + d.dayNum + '</span>' +
          '</div>'
        );
      })
      .join('');

    container.querySelectorAll('.heatmap-tile').forEach(function (tile) {
      tile.addEventListener('mousemove', function (e) {
        const idx = Number(tile.getAttribute('data-idx'));
        const d = heatmapDays[idx];
        showTooltip(
          tooltipEl,
          e,
          '<strong>' + d.fullLabel + '</strong><br>' +
          d.count + ' mission' + (d.count === 1 ? '' : 's') + ' completed'
        );
      });
      tile.addEventListener('mouseleave', function () {
        hideTooltip(tooltipEl);
      });
    });
  }

  global.MARVEL_CHARTS = {
    renderRateRing: renderRateRing,
    renderDailyBarChart: renderDailyBarChart,
    renderDivisionDonut: renderDivisionDonut,
    renderThreatBars: renderThreatBars,
    renderHeatmap: renderHeatmap
  };
})(window);
