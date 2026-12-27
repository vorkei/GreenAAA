import { Dialog, type DialogProps } from './Dialog';

export type DrawerProps = Omit<DialogProps, 'className'> & { side?: 'left' | 'right' };

/** The same behaviour as Dialog, attached to the edge of the screen. */
export function Drawer({ side = 'right', ...rest }: DrawerProps) {
  return <Dialog {...rest} className={`my-0 h-dvh max-h-none w-[min(24rem,88vw)] max-w-none rounded-none border-y-0 ${side === 'right' ? 'ml-auto mr-0 border-r-0' : 'ml-0 mr-auto border-l-0'}`} />;
}
