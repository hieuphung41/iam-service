export class BaseResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: { message: string; code?: string };

  constructor(params: Partial<BaseResponse<T>> = {}) {
    this.success = params.success ?? true;
    this.data = params.data;
    this.error = params.error;
  }
}
