import * as React from 'react';
const Ctx = React.createContext<any>(null);
export const Root = ({ defaultValue, value, onValueChange, children, ...p }: any) => {
  const [v, setV] = React.useState(defaultValue);
  const cur = value ?? v;
  return <Ctx.Provider value={{ cur, set: (x: string) => { setV(x); onValueChange?.(x); } }}><div {...p}>{children}</div></Ctx.Provider>;
};
export const List = React.forwardRef<any, any>((p, ref) => <div ref={ref} role="tablist" {...p} />);
export const Trigger = React.forwardRef<any, any>(({ value, ...p }, ref) => {
  const c = React.useContext(Ctx);
  return <button ref={ref} role="tab" type="button" data-state={c.cur === value ? 'active' : 'inactive'} aria-selected={c.cur === value} onClick={() => c.set(value)} {...p} />;
});
export const Content = React.forwardRef<any, any>(({ value, ...p }, ref) => {
  const c = React.useContext(Ctx);
  return c.cur === value ? <div ref={ref} role="tabpanel" {...p} /> : null;
});
