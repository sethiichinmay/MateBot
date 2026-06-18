(function () {
  'use strict';

  function whenReady(cb) {
    if (window.React && window.ReactDOM && window.Timer && window.Tasks) {
      cb();
    } else {
      setTimeout(() => whenReady(cb), 120);
    }
  }

  whenReady(mount);

  function last7Labels() {
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return days[d.getDay()];
    });
  }

  function studyMinutesPerDay() {
    const sessions = (window.Timer && window.Timer.sessions) || [];
    return Array.from({ length: 7 }, (_, i) => {
      const target = new Date();
      target.setDate(target.getDate() - (6 - i));
      target.setHours(0, 0, 0, 0);
      return sessions
        .filter(s => {
          const d = new Date(s.completedAt);
          d.setHours(0, 0, 0, 0);
          return d.getTime() === target.getTime();
        })
        .reduce((sum, s) => sum + s.duration, 0);
    });
  }

  function categoryBreakdown() {
    const sessions = (window.Timer && window.Timer.sessions) || [];
    const map = {};
    sessions.forEach(s => {
      map[s.category] = (map[s.category] || 0) + s.duration;
    });
    if (Object.keys(map).length === 0) {
      return [
        { label: 'General',  value: 0, color: '#0ea5e9' },
        { label: 'Math',     value: 0, color: '#d946ef' },
        { label: 'Science',  value: 0, color: '#22c55e' },
        { label: 'Coding',   value: 0, color: '#eab308' },
        { label: 'Language', value: 0, color: '#ef4444' },
      ];
    }
    const colors = { general:'#0ea5e9', math:'#d946ef', science:'#22c55e', coding:'#eab308', language:'#ef4444' };
    return Object.entries(map).map(([k, v]) => ({
      label: k.charAt(0).toUpperCase() + k.slice(1),
      value: v,
      color: colors[k] || '#94a3b8',
    }));
  }

  function BarChart({ labels, values }) {
    const { useState, useEffect } = React;
    const [animated, setAnimated] = useState(false);
    const max = Math.max(...values, 1);

    useEffect(() => {
      const t = setTimeout(() => setAnimated(true), 80);
      return () => clearTimeout(t);
    }, []);

    const barColors = ['#0ea5e9','#38bdf8','#7dd3fc','#d946ef','#f0abfc','#0ea5e9','#38bdf8'];

    return React.createElement('div', {
      style: { display:'flex', flexDirection:'column', height:'100%', gap:8 }
    },
      React.createElement('div', {
        style: { display:'flex', alignItems:'flex-end', gap:6, flex:1, paddingTop:8 }
      },
        React.createElement('div', {
          style: { display:'flex', flexDirection:'column', justifyContent:'space-between',
                   height:'100%', paddingBottom:20, minWidth:28 }
        },
          [max, Math.round(max/2), 0].map((v,i) =>
            React.createElement('span', {
              key: i,
              style: { fontSize:10, color:'#94a3b8', lineHeight:1 }
            }, v)
          )
        ),
        ...labels.map((label, i) =>
          React.createElement('div', {
            key: i,
            style: { flex:1, display:'flex', flexDirection:'column',
                     alignItems:'center', justifyContent:'flex-end', gap:4 }
          },
            React.createElement('span', {
              style: { fontSize:10, color:'#0ea5e9', fontWeight:600,
                       opacity: values[i] > 0 ? 1 : 0 }
            }, values[i] > 0 ? values[i]+'m' : ''),
            React.createElement('div', {
              style: {
                width:'70%', borderRadius:6, background: barColors[i],
                height: animated ? `${(values[i]/max)*140}px` : '0px',
                minHeight: values[i] > 0 ? 4 : 2,
                transition: 'height 0.6s cubic-bezier(.4,0,.2,1)',
                opacity: values[i] > 0 ? 1 : 0.15,
              }
            }),
            React.createElement('span', {
              style: { fontSize:11, color:'#64748b', fontWeight:500 }
            }, label)
          )
        )
      )
    );
  }

  function DonutChart({ slices }) {
    const total = slices.reduce((s, x) => s + x.value, 0);
    const isEmpty = total === 0;

    function polarToXY(cx, cy, r, angleDeg) {
      const rad = (angleDeg - 90) * Math.PI / 180;
      return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
    }
    function arcPath(cx, cy, r, startDeg, endDeg) {
      const s = polarToXY(cx, cy, r, startDeg);
      const e = polarToXY(cx, cy, r, endDeg);
      const large = endDeg - startDeg > 180 ? 1 : 0;
      return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
    }

    let cursor = 0;
    const paths = isEmpty
      ? [React.createElement('circle', {
          key:'empty', cx:60, cy:60, r:42,
          fill:'none', stroke:'#e2e8f0', strokeWidth:16
        })]
      : slices.map((slice, i) => {
          const deg = (slice.value / total) * 360;
          const path = arcPath(60, 60, 42, cursor, cursor + deg - 0.5);
          cursor += deg;
          return React.createElement('path', {
            key: i, d: path, fill:'none',
            stroke: slice.color, strokeWidth: 16,
            strokeLinecap: 'round',
          });
        });

    return React.createElement('div', {
      style: { display:'flex', alignItems:'center', gap:16, flexWrap:'wrap', justifyContent:'center' }
    },
      React.createElement('svg', { width:120, height:120, viewBox:'0 0 120 120' },
        ...paths,
        React.createElement('text', {
          x:60, y:56, textAnchor:'middle',
          style:{ fontSize:13, fontWeight:700, fill:'#475569' }
        }, total > 0 ? total+'m' : '—'),
        React.createElement('text', {
          x:60, y:70, textAnchor:'middle',
          style:{ fontSize:9, fill:'#94a3b8' }
        }, 'total')
      ),
      React.createElement('div', { style:{ display:'flex', flexDirection:'column', gap:6 } },
        ...slices.map((s, i) =>
          React.createElement('div', {
            key: i,
            style: { display:'flex', alignItems:'center', gap:6 }
          },
            React.createElement('div', {
              style:{ width:10, height:10, borderRadius:3, background:s.color, flexShrink:0 }
            }),
            React.createElement('span', {
              style:{ fontSize:12, color:'#64748b' }
            }, `${s.label}${s.value > 0 ? ' — '+s.value+'m' : ''}`)
          )
        )
      )
    );
  }

  function StudyTimeWidget() {
    const { useState, useEffect } = React;
    const [data, setData] = useState({ labels: last7Labels(), values: studyMinutesPerDay() });

    useEffect(() => {
      const id = setInterval(() => {
        setData({ labels: last7Labels(), values: studyMinutesPerDay() });
      }, 10_000);
      return () => clearInterval(id);
    }, []);

    const total = data.values.reduce((a,b) => a+b, 0);

    return React.createElement('div', { style:{ height:'100%', minHeight:220, display:'flex', flexDirection:'column' } },
      React.createElement('div', {
        style:{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }
      },
        React.createElement('span', {
          style:{ fontSize:11, color:'#94a3b8' }
        }, total > 0 ? `${total} min this week` : 'Complete sessions to see data'),
        total > 0 && React.createElement('span', {
          style:{ fontSize:11, background:'#dbeafe', color:'#1d4ed8',
                  padding:'2px 8px', borderRadius:99, fontWeight:600 }
        }, '📊 Live')
      ),
      React.createElement('div', { style:{ flex:1 } },
        React.createElement(BarChart, { labels: data.labels, values: data.values })
      )
    );
  }

  function CategoryWidget() {
    const { useState, useEffect } = React;
    const [slices, setSlices] = useState(categoryBreakdown());

    useEffect(() => {
      const id = setInterval(() => setSlices(categoryBreakdown()), 10_000);
      return () => clearInterval(id);
    }, []);

    const total = slices.reduce((s,x) => s+x.value, 0);

    return React.createElement('div', {
      style:{ height:'100%', minHeight:220, display:'flex', flexDirection:'column' }
    },
      React.createElement('div', { style:{ marginBottom:8 } },
        React.createElement('span', {
          style:{ fontSize:11, color:'#94a3b8' }
        }, total > 0 ? `${slices.length} categories tracked` : 'Start sessions to fill this chart')
      ),
      React.createElement('div', {
        style:{ flex:1, display:'flex', alignItems:'center', justifyContent:'center' }
      },
        React.createElement(DonutChart, { slices })
      )
    );
  }

  function mount() {
    const barEl   = document.getElementById('studyTimeChart');
    const donutEl = document.getElementById('categoryChart');

    if (barEl) {
      barEl.innerHTML = '';
      const root = ReactDOM.createRoot ? ReactDOM.createRoot(barEl) : null;
      root ? root.render(React.createElement(StudyTimeWidget)) : ReactDOM.render(React.createElement(StudyTimeWidget), barEl);
    }

    if (donutEl) {
      donutEl.innerHTML = '';
      const root = ReactDOM.createRoot ? ReactDOM.createRoot(donutEl) : null;
      root ? root.render(React.createElement(CategoryWidget)) : ReactDOM.render(React.createElement(CategoryWidget), donutEl);
    }

    console.log('⚛️ React charts mounted');
  }

})();