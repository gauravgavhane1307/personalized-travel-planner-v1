import { getTripDurationDays } from "./formatters";

export function validateTripPlannerForm(values) {
  const errors = {};

  const destination = (values.destination || "").trim();
  if (destination.length < 2) {
    errors.destination = "Enter a destination or region (at least 2 characters).";
  } else if (destination.length > 150) {
    errors.destination = "Destination must be 150 characters or fewer.";
  }

  if (!values.startDate) {
    errors.startDate = "Select a start date.";
  }
  if (!values.endDate) {
    errors.endDate = "Select an end date.";
  }

  if (values.startDate && values.endDate) {
    if (values.endDate < values.startDate) {
      errors.endDate = "End date must be on or after the start date.";
    } else {
      const days = getTripDurationDays(values.startDate, values.endDate);
      if (days > 14) {
        errors.endDate = "Trips can currently be generated for up to 14 days.";
      }
    }
  }

  const travellers = Number(values.travellersCount);
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 50) {
    errors.travellersCount = "Travellers must be between 1 and 50.";
  }

  const budget = Number(values.budgetTotal);
  if (Number.isNaN(budget) || budget <= 0 || budget > 1000000) {
    errors.budgetTotal = "Enter a valid budget greater than 0 (up to 1,000,000).";
  }

  if (!values.travelStyle) {
    errors.travelStyle = "Choose a travel style.";
  }

  if ((values.notes || "").length > 500) {
    errors.notes = "Additional instructions must be 500 characters or fewer.";
  }

  return errors;
}

export function validateAuthForm({ email, password, fullName, isRegister = false }) {
  const errors = {};
  const trimmedEmail = (email || "").trim();

  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password || password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  if (isRegister && (!fullName || fullName.trim().length < 2)) {
    errors.fullName = "Enter your name (at least 2 characters).";
  }

  return errors;
}
