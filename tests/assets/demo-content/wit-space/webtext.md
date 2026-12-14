---
template: default
meta_title: WitSpace — ARR Demo
meta_description: Development specimens for the WitSpace organism — weather-state overrides, snow intensity, geometry and tilt.
---

# WitSpace

Development specimens for the extruded logo organism. The weather check
still runs in the browser for every specimen; the explicit weather fields
only override selected structured state values so the animation states can
be compared predictably.

## Forced default aquarium

Clear, warm daytime weather keeps the default fish-and-bubble state even
when the browser guess would produce snow.

<witSpace size="800" maxTilt="24" weatherCondition="clear" weatherIntensity="none" weatherTemperature="warm" weatherDaylight="day" />

## Snow intensity

The four snow specimens share the same size, temperature and daylight
state so only the density changes.

### None — half density

<witSpace size="800" maxTilt="24" weatherCondition="snow" weatherIntensity="none" weatherTemperature="cold" weatherDaylight="day" />

### Light — base density

<witSpace size="800" maxTilt="24" weatherCondition="snow" weatherIntensity="light" weatherTemperature="cold" weatherDaylight="day" />

### Medium — double density

<witSpace size="800" maxTilt="24" weatherCondition="snow" weatherIntensity="medium" weatherTemperature="cold" weatherDaylight="day" />

### Heavy — quadruple density

<witSpace size="800" maxTilt="24" weatherCondition="snow" weatherIntensity="heavy" weatherTemperature="cold" weatherDaylight="day" />

## Geometry variants

### Compact, shallow and stable

<witSpace size="800" maxTilt="8" depth="32" weatherCondition="clear" weatherIntensity="none" weatherTemperature="warm" weatherDaylight="day" />

### Larger, deep and reactive

<witSpace size="800" maxTilt="38" depth="110" weatherCondition="clear" weatherIntensity="none" weatherTemperature="warm" weatherDaylight="day" />
