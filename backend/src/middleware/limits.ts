import { rateLimit } from "./rateLimit.js";

const wait = (minutes: number) => `Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;

/** Wrong passwords: 10 per 15 minutes per device. Correct sign-ins are not counted. */
export const signInLimit = rateLimit({
  minutes: 15,
  max: 10,
  failuresOnly: true,
  message: (m) => `Too many wrong sign-in attempts. ${wait(m)}`,
});

/** The shop's enquiry and appointment form: 5 per 15 minutes per device. */
export const enquiryLimit = rateLimit({
  minutes: 15,
  max: 5,
  message: (m) => `Too many messages sent from this device. ${wait(m)}`,
});

/** Order requests from the bag: 10 per 15 minutes per device. */
export const orderLimit = rateLimit({
  minutes: 15,
  max: 10,
  message: (m) => `Too many orders sent from this device. ${wait(m)}`,
});
