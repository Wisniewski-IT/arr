'use client'

import * as React from 'react'

const SOUTHERN_REGIONS = new Set([
  'AR', 'AU', 'BO', 'BR', 'BW', 'CL', 'MG', 'MU', 'MZ', 'NA', 'NZ', 'PE', 'PY', 'UY', 'ZA', 'ZW',
])
const SOUTHERN_TIMEZONE =
  /Australia|Auckland|Antarctica|Argentina|Chile|Santiago|Sao_Paulo|Montevideo|Asuncion|Johannesburg|Harare|Maputo|Windhoek/
const NORTHERN_SEASONS = [
  'winter', 'winter', 'spring', 'spring', 'spring', 'summer',
  'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter',
] as const

export type WeatherAnimationState = {
  condition: 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm' | 'fog'
  intensity: 'none' | 'light' | 'medium' | 'heavy'
  daylight: 'day' | 'night'
  temperature: 'cold' | 'mild' | 'warm'
}

export type WeatherGuessResult = {
  state: WeatherAnimationState
  timeZone: string
}

export type WeatherAnimationOverride = Partial<WeatherAnimationState>

const SEASON_WEATHER_STATES = {
  winter: { condition: 'cloudy', intensity: 'none', temperature: 'cold' },
  spring: { condition: 'rain', intensity: 'light', temperature: 'mild' },
  summer: { condition: 'clear', intensity: 'none', temperature: 'warm' },
  autumn: { condition: 'cloudy', intensity: 'light', temperature: 'mild' },
} as const

const isSnowMonth = (month: number, southern: boolean) =>
  southern ? month >= 4 && month <= 8 : month >= 10 || month <= 2

const createWeatherGuess = (): WeatherGuessResult => {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown timezone'
  const region = navigator.language.split(/[-_]/)[1]?.toUpperCase()
  const southern = region
    ? SOUTHERN_REGIONS.has(region)
    : SOUTHERN_TIMEZONE.test(timeZone)
  const now = new Date()
  const month = now.getMonth()
  const season = NORTHERN_SEASONS[southern ? (month + 6) % 12 : month]
  const hour = now.getHours()
  const sunrise = season === 'winter' ? 8 : season === 'summer' ? 6 : 7
  const sunset = season === 'winter' ? 17 : season === 'summer' ? 21 : 19
  const seasonal = SEASON_WEATHER_STATES[season]
  const coldMonth = isSnowMonth(month, southern)
  const temperature = coldMonth ? 'cold' : seasonal.temperature
  const snowing = coldMonth && temperature === 'cold'
  return {
    state: {
      ...seasonal,
      condition: snowing ? 'snow' : seasonal.condition,
      intensity: snowing ? 'light' : seasonal.intensity,
      temperature,
      daylight: hour >= sunrise && hour < sunset ? 'day' : 'night',
    },
    timeZone,
  }
}

/** Browser-session weather guess, collected client-side after mount.
    Optional state fields can be overridden for development specimens. */
const useWeatherGuess = (override: WeatherAnimationOverride = {}) => {
  const [guess, setGuess] = React.useState<WeatherGuessResult | null>(null)
  const { condition, daylight, intensity, temperature } = override

  React.useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const browserGuess = createWeatherGuess()
      setGuess({
        ...browserGuess,
        state: {
          ...browserGuess.state,
          ...(condition ? { condition } : {}),
          ...(daylight ? { daylight } : {}),
          ...(intensity ? { intensity } : {}),
          ...(temperature ? { temperature } : {}),
        },
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [condition, daylight, intensity, temperature])

  return guess
}

export { useWeatherGuess }
