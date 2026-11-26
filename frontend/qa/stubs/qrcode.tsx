import * as React from 'react';
export const QRCodeSVG = ({ value, size = 128 }: any) => <svg width={size} height={size} data-qr={value}><rect width={size} height={size} fill="#fff" stroke="#000" /></svg>;
export default QRCodeSVG;
