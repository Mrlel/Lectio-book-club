/** Déclarations minimales de page-flip (StPageFlip), qui n'en fournit pas. */
declare module 'page-flip' {
  export interface FlipSetting {
    startPage: number
    size: 'fixed' | 'stretch'
    width: number
    height: number
    minWidth: number
    maxWidth: number
    minHeight: number
    maxHeight: number
    drawShadow: boolean
    flippingTime: number
    usePortrait: boolean
    startZIndex: number
    autoSize: boolean
    maxShadowOpacity: number
    showCover: boolean
    mobileScrollSupport: boolean
    clickEventForward: boolean
    useMouseEvents: boolean
    swipeDistance: number
    showPageCorners: boolean
    disableFlipByClick: boolean
  }

  export interface PageRect {
    left: number
    top: number
    width: number
    height: number
    pageWidth: number
  }

  export interface EvenementFlip<T> {
    data: T
    object: PageFlip
  }

  export class PageFlip {
    constructor(element: HTMLElement, reglages: Partial<FlipSetting>)
    loadFromHTML(pages: NodeListOf<HTMLElement> | HTMLElement[]): void
    destroy(): void
    update(): void
    flip(page: number, coin?: 'top' | 'bottom'): void
    flipNext(coin?: 'top' | 'bottom'): void
    flipPrev(coin?: 'top' | 'bottom'): void
    turnToPage(page: number): void
    getPageCount(): number
    getCurrentPageIndex(): number
    getOrientation(): 'portrait' | 'landscape'
    getBoundsRect(): PageRect
    on(evenement: 'flip', rappel: (e: EvenementFlip<number>) => void): this
    on(
      evenement: 'changeOrientation',
      rappel: (e: EvenementFlip<'portrait' | 'landscape'>) => void,
    ): this
    on(evenement: 'changeState', rappel: (e: EvenementFlip<string>) => void): this
    on(evenement: 'init' | 'update', rappel: (e: EvenementFlip<unknown>) => void): this
  }
}
