export const FLUID_WIDTHS = [480, 768, 960, 1280, 1600, 1920, 2560] as const
export const FIXED_WIDTHS = [32, 44, 48, 64, 88, 96, 128, 132, 144, 192, 256, 384] as const
export const TRANSITIONAL_WIDTHS = [640] as const
export const DEVICE_SIZES = [...FLUID_WIDTHS.slice(0, 1), ...TRANSITIONAL_WIDTHS, ...FLUID_WIDTHS.slice(1)]
export const IMAGE_SIZES = [...FIXED_WIDTHS]
export const OPTIMIZER_WIDTHS: number[] = [...new Set([...DEVICE_SIZES, ...IMAGE_SIZES])].sort((a, b) => a - b)
