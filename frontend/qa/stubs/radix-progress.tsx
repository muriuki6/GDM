import * as React from 'react';
export const Root = React.forwardRef<any, any>(({ value = 0, children, ...p }, ref) => <div ref={ref} role="progressbar" aria-valuenow={value} data-slot="progress" {...p}>{children}</div>);
export const Indicator = React.forwardRef<any, any>(({ style, ...p }, ref) => <div ref={ref} data-slot="progress-indicator" style={style} {...p} />);
