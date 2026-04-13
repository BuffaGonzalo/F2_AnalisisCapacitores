import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Settings2, Activity, Info, Sigma, Zap, Clock } from 'lucide-react';

const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

// Función de utilidad para generar escalas y ticks legibles (estilo D3)
const getTicks = (maxValue, count = 5) => {
  if (maxValue <= 0) return { ticks: [0, 1, 2, 3, 4, 5], maxDisplay: 5 };
  
  const roughStep = maxValue / count;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalizedStep = roughStep / magnitude;
  
  let niceStep;
  if (normalizedStep < 1.5) niceStep = 1;
  else if (normalizedStep < 3) niceStep = 2;
  else if (normalizedStep < 7) niceStep = 5;
  else niceStep = 10;
  
  const step = niceStep * magnitude;
  const ticks = [];
  // Aseguramos que la gráfica vaya un poco más allá del valor máximo
  const maxDisplay = Math.ceil(maxValue / step) * step + step; 
  
  for (let i = 0; i * step <= maxDisplay; i++) {
    ticks.push(i * step);
  }
  
  return { ticks, maxDisplay };
};

export default function App() {
  const [capacitors, setCapacitors] = useState([
    { id: 1, name: 'Capacitor A', c: 10, v: 12, t: 10, color: COLORS[0] }, 
    { id: 2, name: 'Capacitor B', c: 22, v: 5, t: 15, color: COLORS[1] },
  ]);

  const [graphMode, setGraphMode] = useState('QvsV');

  // Cálculos de Q, Energía y Potencia individual
  const data = useMemo(() => {
    return capacitors.map(cap => {
      const q = cap.c * cap.v; 
      const energy = 0.5 * q * cap.v; 
      const power = cap.t > 0 ? energy / cap.t : 0;
      return { ...cap, q, energy, power };
    });
  }, [capacitors]);

  const addCapacitor = () => {
    if (capacitors.length >= COLORS.length) {
      alert("Límite máximo de capacitores alcanzado.");
      return;
    }
    const nextId = Math.max(0, ...capacitors.map(c => c.id)) + 1;
    const color = COLORS[capacitors.length % COLORS.length];
    setCapacitors([...capacitors, { id: nextId, name: `Cap. ${String.fromCharCode(64 + nextId)}`, c: 15, v: 10, t: 10, color }]);
  };

  const updateCapacitor = (id, field, value) => {
    setCapacitors(caps => caps.map(c => {
      if (c.id === id) {
        // Solo convertimos a número si el campo no es el nombre
        return { ...c, [field]: field === 'name' ? value : Number(value) };
      }
      return c;
    }));
  };

  const removeCapacitor = (id) => {
    setCapacitors(caps => caps.filter(c => c.id !== id));
  };

  // Configuración del SVG y Escalas
  const svgWidth = 800;
  const svgHeight = 450;
  const margin = { top: 40, right: 40, bottom: 60, left: 80 };
  const plotWidth = svgWidth - margin.left - margin.right;
  const plotHeight = svgHeight - margin.top - margin.bottom;

  // Determinar los máximos reales
  const maxV = Math.max(0.1, ...data.map(d => d.v));
  const maxQ = Math.max(0.1, ...data.map(d => d.q));

  // Generar Ticks basados en el modo
  const maxXValue = graphMode === 'QvsV' ? maxV : maxQ;
  const maxYValue = graphMode === 'QvsV' ? maxQ : maxV;

  const xAxis = getTicks(maxXValue, 6);
  const yAxis = getTicks(maxYValue, 5);

  const scaleX = (val) => margin.left + (val / xAxis.maxDisplay) * plotWidth;
  const scaleY = (val) => margin.top + plotHeight - (val / yAxis.maxDisplay) * plotHeight;

  const xAxisLabel = graphMode === 'QvsV' ? 'Voltaje (V)' : 'Carga (μC)';
  const yAxisLabel = graphMode === 'QvsV' ? 'Carga (μC)' : 'Voltaje (V)';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Cabecera */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 text-slate-900">
              <Activity className="w-8 h-8 text-blue-600" />
              Análisis Avanzado de Capacitores
            </h1>
            <p className="text-slate-500 mt-1">Curvas características e Integración de Energía</p>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-lg self-start lg:self-auto">
            <button 
              onClick={() => setGraphMode('QvsV')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${graphMode === 'QvsV' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Q vs V (Pendiente = C)
            </button>
            <button 
              onClick={() => setGraphMode('VvsQ')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${graphMode === 'VvsQ' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
            >
              V vs Q (Pendiente = 1/C)
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Columna Izquierda: Controles y Fórmulas */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Settings2 className="w-5 h-5" />
                  Parámetros
                </h2>
                <button 
                  onClick={addCapacitor}
                  className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                  title="Añadir Capacitor"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                {capacitors.map((cap) => (
                  <div key={cap.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1.5 h-full" style={{ backgroundColor: cap.color }}></div>
                    
                    <div className="flex justify-between items-start mb-3 ml-2">
                      <input 
                        type="text" 
                        value={cap.name}
                        onChange={(e) => updateCapacitor(cap.id, 'name', e.target.value)}
                        className="font-medium bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 outline-none w-3/4 px-1"
                      />
                      <button 
                        onClick={() => removeCapacitor(cap.id)}
                        className="text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-3 ml-2">
                      <div>
                        <div className="flex justify-between text-xs mb-1 text-slate-600">
                          <span>Capacidad (C)</span>
                          <span className="font-medium">{cap.c} μF</span>
                        </div>
                        <input 
                          type="range" min="1" max="100" step="1"
                          value={cap.c} onChange={(e) => updateCapacitor(cap.id, 'c', e.target.value)}
                          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1 text-slate-600">
                          <span>Voltaje (V)</span>
                          <span className="font-medium">{cap.v} V</span>
                        </div>
                        <input 
                          type="range" min="1" max="100" step="1"
                          value={cap.v} onChange={(e) => updateCapacitor(cap.id, 'v', e.target.value)}
                          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Teoría y Fórmula dW = V dq */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-5 rounded-2xl border border-blue-100">
              <h3 className="font-semibold flex items-center gap-2 mb-3 text-blue-900">
                <Info className="w-5 h-5 text-blue-600" />
                Trabajo y Energía
              </h3>
              <p className="text-sm text-blue-800 mb-3 leading-relaxed">
                El trabajo <strong>dW</strong> necesario para transferir una carga <strong>dq</strong> a una diferencia de potencial <strong>V</strong> es:
              </p>
              <div className="bg-white p-3 rounded-lg border border-blue-100 font-mono text-center text-sm mb-3 shadow-sm text-slate-700">
                dW = V · dq = (q / C) · dq
              </div>
              <p className="text-sm text-blue-800 mb-3 leading-relaxed">
                Integrando desde carga nula hasta <strong>Q</strong>, obtenemos el área bajo la curva (Energía <strong>U</strong>):
              </p>
              <div className="bg-white p-3 rounded-lg border border-blue-100 font-mono text-center text-sm shadow-sm text-slate-700 flex flex-col gap-2">
                <span>U = ∫ (q / C) dq</span>
                <span className="font-bold text-blue-600 border-t border-slate-100 pt-2">U = ½ (Q² / C) = ½ Q·V</span>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Gráfico y Tabla */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Contenedor del Gráfico SVG */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 overflow-x-auto relative">
              <h2 className="text-lg font-semibold mb-4 text-center">
                Gráfica {graphMode === 'QvsV' ? 'Carga (Q) vs Voltaje (V)' : 'Voltaje (V) vs Carga (Q)'}
              </h2>
              <div className="min-w-[600px]">
                <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto font-sans">
                  
                  {/* Cuadrícula (Grid) en base a los Ticks calculados */}
                  {xAxis.ticks.map((tick, i) => {
                    const x = scaleX(tick);
                    return (
                      <g key={`grid-x-${i}`}>
                        <line x1={x} y1={margin.top} x2={x} y2={svgHeight - margin.bottom} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 4" />
                        <text x={x} y={svgHeight - margin.bottom + 20} textAnchor="middle" fill="#64748b" fontSize="12">{tick}</text>
                      </g>
                    );
                  })}

                  {yAxis.ticks.map((tick, i) => {
                    const y = scaleY(tick);
                    return (
                      <g key={`grid-y-${i}`}>
                        <line x1={margin.left} y1={y} x2={svgWidth - margin.right} y2={y} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 4" />
                        <text x={margin.left - 12} y={y} textAnchor="end" alignmentBaseline="middle" fill="#64748b" fontSize="12">{tick}</text>
                      </g>
                    );
                  })}

                  {/* Ejes Principales */}
                  <line x1={margin.left} y1={margin.top} x2={margin.left} y2={svgHeight - margin.bottom} stroke="#64748b" strokeWidth="2" />
                  <line x1={margin.left} y1={svgHeight - margin.bottom} x2={svgWidth - margin.right} y2={svgHeight - margin.bottom} stroke="#64748b" strokeWidth="2" />

                  {/* Etiquetas de ejes */}
                  <text x={svgWidth / 2} y={svgHeight - 10} textAnchor="middle" fill="#334155" className="text-sm font-bold">
                    {xAxisLabel}
                  </text>
                  <text x={-(svgHeight / 2)} y={20} transform="rotate(-90)" textAnchor="middle" fill="#334155" className="text-sm font-bold">
                    {yAxisLabel}
                  </text>

                  {/* Dibujar áreas y líneas de capacitores */}
                  {data.map((d) => {
                    const endXValue = graphMode === 'QvsV' ? d.v : d.q;
                    const endYValue = graphMode === 'QvsV' ? d.q : d.v;
                    
                    const x0 = scaleX(0);
                    const y0 = scaleY(0);
                    const x1 = scaleX(endXValue);
                    const y1 = scaleY(endYValue);

                    return (
                      <g key={d.id} className="transition-all duration-300 ease-in-out group">
                        {/* Área sombreada (Triángulo que representa dW integrado) */}
                        <polygon 
                          points={`${x0},${y0} ${x1},${y0} ${x1},${y1}`}
                          fill={d.color}
                          opacity="0.15"
                          className="hover:opacity-30 cursor-pointer transition-opacity"
                        />
                        {/* Línea de Pendiente */}
                        <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={d.color} strokeWidth="3" strokeLinecap="round" />
                        {/* Punto Final */}
                        <circle cx={x1} cy={y1} r="6" fill={d.color} />
                        {/* Etiqueta */}
                        <text x={x1} y={y1 - 15} textAnchor="middle" fill={d.color} fontSize="13" fontWeight="bold">
                          {d.name}
                        </text>
                        {/* Indicador de dW = V dq en el gráfico (ilustrativo en el centro del triángulo) */}
                        <text x={x1 - (x1 - x0)/3} y={y0 - (y0 - y1)/3} fill={d.color} fontSize="11" opacity="0.8" fontWeight="600" textAnchor="middle">
                          U = {d.energy.toFixed(0)} μJ
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Tabla de Resultados Individuales con Diseño de Tarjetas */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
              <h2 className="text-lg font-semibold mb-6 text-slate-800">Cálculos Individuales: Energía y Potencia</h2>
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="border-b-2 border-slate-100 text-sm text-slate-500">
                    <th className="pb-3 pl-2 w-1/4">Capacitor y Datos</th>
                    <th className="pb-3 w-1/4 pr-4">Tiempo de Descarga (t)</th>
                    <th className="pb-3 w-1/4 px-2">Energía Almacenada (U)</th>
                    <th className="pb-3 w-1/4 px-2">Potencia (P)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map(d => (
                    <tr key={d.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="py-4 pl-2">
                        <div className="flex items-center gap-2 font-medium text-base mb-2" style={{ color: d.color }}>
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }}></span>
                          {d.name}
                        </div>
                        <div className="text-xs text-slate-500 ml-5 flex flex-col gap-1">
                          <span>C = {d.c.toFixed(1)} μF</span>
                          <span>V = {d.v.toFixed(1)} V</span>
                          <span className="font-medium text-slate-700">Q = {d.q.toFixed(1)} μC</span>
                        </div>
                      </td>
                      <td className="py-4 pr-6 align-middle">
                        <div className="flex justify-between text-xs mb-2 text-slate-600">
                          <span className="flex items-center gap-1 font-medium"><Clock className="w-3.5 h-3.5"/> Tiempo</span>
                          <span className="font-bold text-blue-600">{d.t} ms</span>
                        </div>
                        <input 
                          type="range" min="1" max="100" step="1"
                          value={d.t} onChange={(e) => updateCapacitor(d.id, 't', e.target.value)}
                          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                        <p className="text-[10px] text-slate-400 mt-2">Ajusta para ver la potencia</p>
                      </td>
                      <td className="py-4 px-2 align-middle">
                        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-3 border border-emerald-100 flex flex-col justify-center items-start shadow-sm h-full">
                          <div className="flex items-center gap-1.5 text-emerald-800 mb-1 text-xs font-semibold">
                            <Sigma className="w-4 h-4 text-emerald-600" /> Energía (U)
                          </div>
                          <div className="text-xl font-bold text-emerald-900 mt-1">
                            {d.energy.toFixed(1)} <span className="text-xs font-normal opacity-70">μJ</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-2 align-middle">
                        <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-3 border border-orange-100 flex flex-col justify-center items-start shadow-sm h-full">
                          <div className="flex items-center gap-1.5 text-orange-800 mb-1 text-xs font-semibold">
                            <Zap className="w-4 h-4 text-orange-500" /> Potencia (P)
                          </div>
                          <div className="text-xl font-bold text-orange-900 mt-1">
                            {d.power.toFixed(2)} <span className="text-xs font-normal opacity-70">mW</span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}