import { useRef, useEffect } from 'react';
// P3：折线图独立组件，只注册折线图需要的模块（互相不共享注册，按页面只加载需要的图表）。
import { use, init } from 'echarts/core';
import { LineChart as EChartsLineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, TitleComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([EChartsLineChart, GridComponent, TooltipComponent, TitleComponent, CanvasRenderer]);

export default function LineChartView({ option, style = { height: '300px' }, className = '' }) {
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