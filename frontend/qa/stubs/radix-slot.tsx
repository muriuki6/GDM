import * as React from 'react';
// QA stub of @radix-ui/react-slot: merges props onto the single child element.
export const Slot = React.forwardRef<any, any>(({ children, ...props }, ref) => {
  if (!React.isValidElement(children)) return null;
  const c: any = children;
  return React.cloneElement(c, { ...props, ...c.props, className: [props.className, c.props.className].filter(Boolean).join(' '), ref });
});
