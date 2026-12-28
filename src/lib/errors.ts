/** The message of a caught error, or a fallback */
export const getErrorMessage = (error: unknown, fallback = 'Please try again') =>
  (error instanceof Error && error.message) || fallback;
