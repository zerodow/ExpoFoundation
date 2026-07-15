import { memo, useMemo } from 'react';
import Svg, { Path, Polyline } from 'react-native-svg';

interface SparklineProps {
  /** Normalised 0..1 samples. */
  points: number[];
  color: string;
  height?: number;
}

/** Virtual width the path is drawn in; the Svg stretches this to fill its box. */
const VIEWBOX_WIDTH = 100;

/**
 * A width-responsive SVG sparkline: filled area under a polyline, drawn in a
 * fixed viewBox and stretched to the parent width. Memoised so scrolling a
 * recycled row never rebuilds the path unless the samples change.
 */
export const Sparkline = memo(function Sparkline({ points, color, height = 34 }: SparklineProps) {
  const { line, area } = useMemo(() => {
    if (points.length < 2) return { line: '', area: '' };
    const stepX = VIEWBOX_WIDTH / (points.length - 1);
    const coords = points.map((v, i) => `${(i * stepX).toFixed(1)},${(height - v * height).toFixed(1)}`);
    return {
      line: coords.join(' '),
      area: `M 0,${height} L ${coords.join(' L ')} L ${VIEWBOX_WIDTH},${height} Z`,
    };
  }, [points, height]);

  return (
    <Svg
      width="100%"
      height={height}
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${height}`}
      preserveAspectRatio="none"
    >
      <Path d={area} fill={color} fillOpacity={0.12} />
      <Polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </Svg>
  );
});
