import Farm from '../models/Farm.js';
import { errorResponse } from '../utils/apiResponse.js';
import { getWeatherForecast, WeatherUnavailableError } from '../services/weatherService.js';

/**
 * @desc    Get current & 5-day weather forecast for a farm (FR-11)
 * @route   GET /api/v1/weather?farmId=<id>
 * @access  Private (Farmer own farm / Admin read)
 */
export const getFarmWeather = async (req, res, next) => {
  try {
    const { farmId } = req.query;

    const farm = await Farm.findById(farmId).lean();
    if (!farm) {
      return errorResponse(res, 404, 'Farm not found.');
    }

    if (
      req.user.role !== 'admin' &&
      farm.owner.toString() !== req.user._id.toString()
    ) {
      return errorResponse(res, 403, 'Forbidden: You do not have permission to view weather for this farm.');
    }

    const lat = farm.location?.coordinates?.lat;
    const lng = farm.location?.coordinates?.lng;

    if (
      lat === null ||
      lat === undefined ||
      lng === null ||
      lng === undefined ||
      Number.isNaN(Number(lat)) ||
      Number.isNaN(Number(lng))
    ) {
      return res.status(422).json({
        success: false,
        code: 'FARM_LOCATION_MISSING',
        message: 'Farm location coordinates are missing. Add latitude and longitude in Profile.',
      });
    }

    const locationName =
      [farm.location?.city, farm.location?.state].filter(Boolean).join(', ') || farm.name;

    const weather = await getWeatherForecast({
      lat: Number(lat),
      lng: Number(lng),
      locationName,
    });

    return res.status(200).json({
      success: true,
      data: weather,
    });
  } catch (err) {
    if (err instanceof WeatherUnavailableError) {
      return res.status(502).json({
        success: false,
        code: 'WEATHER_UNAVAILABLE',
        message: 'Weather information is currently unavailable. Please try again shortly.',
      });
    }
    return next(err);
  }
};
