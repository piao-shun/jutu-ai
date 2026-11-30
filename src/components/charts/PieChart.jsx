import { useRef, useEffect } from 'react';
// P3：饼图独立组件，只注册饼图需要的模块（互相不共享注册，按页面只加载需要的图表）。
// 项目饼图 option 无 legend，故不注册 LegendComponent。
import { use, init } from 'echarts/core';
import { PieChart as EChartsPieChart } from 'echarts/charts';
import { TooltipComponent, TitleComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([EChartsPieChart, TooltipComponent, TitleComponent, CanvasRenderer]);

export default function PieChartView({ option, style = { height: '300px' }, className = '' }) {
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