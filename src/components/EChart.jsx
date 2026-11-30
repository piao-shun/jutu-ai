import { useRef, useEffect } from 'react';
// P0-2 按需引入：只注册项目实际用到的图表（radar/bar/line/pie）与组件，
// 相比 import * as echarts 可减少数百 KB 的首屏体积
import { use, init } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { RadarChart, BarChart, LineChart, PieChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
} from 'echarts/components';

use([
  CanvasRenderer,
  RadarChart,
  BarChart,
  LineChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
]);

export default function EChart({ option, style = { height: '300px' }, className = '' }) {
  const ref = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    chartRef.current = init(ref.current);
    chartRef.current.setOption(option);

    const handleResize = () => chartRef.current && chartRef.current.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chartRef.current && chartRef.current.dispose();
    };
  }, []);

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.setOption(option, true);
    }
  }, [option]);

  return <div ref={ref} style={style} className={className} />;
}
