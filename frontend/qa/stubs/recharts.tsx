import * as React from 'react';
const Box = ({ children, height }: any) => <div data-stub="chart" style={{ height: height ?? 100 }}>{children}</div>;
export const ResponsiveContainer = Box; export const AreaChart = Box; export const BarChart = Box; export const LineChart = Box;
const Nil = () => null;
export const Area = Nil, Bar = Nil, Line = Nil, XAxis = Nil, YAxis = Nil, CartesianGrid = Nil, Tooltip = Nil, Legend = Nil;
