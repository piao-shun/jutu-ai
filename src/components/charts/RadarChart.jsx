import { useRef, useEffect } from 'react';
// P3：雷达图独立组件，只注册雷达图需要的模块（互相不共享注册，按页面只加载需要的图表）。
// RadarComponent 是 radar 坐标系组件（规格清单遗漏的必要项，缺它雷达图不渲染）。
import { use, init } from 'echarts/core';
import { RadarChart as EChartsRadarChart } from 'echarts/charts';
import { RadarComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([EChartsRadarChart, RadarComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

export default function RadarChartView({ option, style = { height: '300px' }, className = '' }) {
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