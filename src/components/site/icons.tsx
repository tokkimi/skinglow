const P = { width: 19, height: 19, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const Instagram = () => <svg {...P}><rect x="3.5" y="3.5" width="17" height="17" rx="4.8" /><circle cx="12" cy="12" r="4" /><circle cx="17" cy="7" r=".6" fill="currentColor" /></svg>;
export const Whatsapp = () => <svg {...P}><path d="M3.8 20.2l1.2-4.1a8.4 8.4 0 1 1 3.1 3L3.8 20.2Z" /><path d="M9.1 8.1c-.9.6-.9 1.9-.1 3.3.9 1.6 2.2 2.9 3.8 3.6 1.4.6 2.5.5 3-.4l.2-.8-2-1-.9 1c-1.300-.6-2.200-1.500-2.800-2.800l.9-.9-1-2-1.100 0Z" /></svg>;
export const Phone = () => <svg {...P}><path d="M6.300 3.800h2.600l1.500 4-1.900 1.500a11.500 11.500 0 0 0 5.200 5.200l1.500-1.900 4 1.500v2.600a2 2 0 0 1-2.200 2A15.700 15.700 0 0 1 4.300 6a2 2 0 0 1 2-2.200Z" /></svg>;
export const Heart = ({ on }: { on?: boolean }) => <svg {...P} fill={on ? "currentColor" : "none"}><path d="M12 20s-7.800-4.600-7.800-10.200A4.300 4.300 0 0 1 12 7.300a4.300 4.300 0 0 1 7.800 2.500C19.800 15.400 12 20 12 20Z" /></svg>;
export const Person = () => <svg {...P}><circle cx="12" cy="8" r="3.800" /><path d="M4.800 20.200c.6-3.900 3.500-6 7.200-6s6.600 2.100 7.200 6" /></svg>;
export const Bag = () => <svg {...P}><path d="M5.500 8.500h13l.9 11.700H4.600L5.500 8.500Z" /><path d="M8.800 8.500V7a3.200 3.200 0 0 1 6.400 0v1.500" /></svg>;
export const Close = () => <svg {...P} strokeWidth={1.2}><path d="M5 5l14 14M19 5L5 19" /></svg>;
export const Arrow = ({ back }: { back?: boolean }) => <svg {...P}><path d={back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg>;
export const CameraIcon = () => <svg {...P} width={24} height={24} strokeWidth={1.2}><path d="M4 8.200h3.300l1.500-2.400h6.400l1.500 2.400H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.200" r="3.600" /></svg>;
