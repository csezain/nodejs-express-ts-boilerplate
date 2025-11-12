type ResponseType<T> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
};

type ResponseOptions<T> = {
  data?: T;
  message: string;
  error?: boolean;
};

export function createResponse<T>({
  data,
  message = 'Request successful',
  error,
}: ResponseOptions<T>): ResponseType<T> {
  return error
    ? { success: false, error: message }
    : { success: true, message, ...(Boolean(data) && { data }) };
}
