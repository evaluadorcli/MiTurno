export interface ApiSuccessPayload<T> {
  success: true
  data: T
  message: string
}

export interface ApiErrorPayload {
  success: false
  error: {
    code: string
    message: string
  }
}
