import * as RadixTabs from '@radix-ui/react-tabs'
import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'

/**
 * Abas (Radix): <Tabs defaultValue="a"><TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList>
 * <TabsContent value="a">…</TabsContent></Tabs>
 */
export function Tabs({ className, ...props }: ComponentProps<typeof RadixTabs.Root>) {
  return <RadixTabs.Root className={cx('flex flex-col', className)} {...props} />
}

export function TabsList({ className, ...props }: ComponentProps<typeof RadixTabs.List>) {
  return (
    <RadixTabs.List
      className={cx('flex gap-1 overflow-x-auto border-b border-fio [scrollbar-width:none]', className)}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof RadixTabs.Trigger>) {
  return (
    <RadixTabs.Trigger
      className={cx(
        '-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-base font-medium whitespace-nowrap text-tinta-2',
        'transition-colors duration-150 hover:text-tinta focus-visible:outline-offset-[-2px]',
        'data-[state=active]:border-marca data-[state=active]:text-tinta',
        'disabled:pointer-events-none disabled:opacity-55',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: ComponentProps<typeof RadixTabs.Content>) {
  return <RadixTabs.Content className={cx('pt-5', className)} {...props} />
}
