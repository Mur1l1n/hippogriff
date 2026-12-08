import { validateCredentials, validateSubnetwork } from "../validators.js";
import { AppError } from "../utils/app-error.js";

export const validateAuth = (includeName) => (request, _response, next) => {
  const error = validateCredentials(request.body || {}, includeName);
  if (error) {
    next(new AppError(error, 400));
    return;
  }
  next();
};

export const validateSubnetworkBody = (request, _response, next) => {
  const validated = validateSubnetwork(request.body);
  if (validated.error) {
    next(new AppError(validated.error, 400));
    return;
  }
  request.validatedBody = validated.data;
  next();
};
