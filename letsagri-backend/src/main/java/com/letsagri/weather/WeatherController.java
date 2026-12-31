package com.letsagri.weather;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/weather")
public class WeatherController {

    private final WeatherProviderAdapter adapter;

    public WeatherController(WeatherProviderAdapter adapter) {
        this.adapter = adapter;
    }

    @GetMapping("/summary")
    public WeatherProviderAdapter.WeatherSummary summary(
        @RequestParam(defaultValue = "Madhya Pradesh") String state,
        @RequestParam(defaultValue = "Sehore") String district
    ) {
        return adapter.fetchSummary(state, district);
    }
}
