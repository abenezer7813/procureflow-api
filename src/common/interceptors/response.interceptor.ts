import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Response } from 'express';
import { Observable, map } from 'rxjs';

export interface ApiResponse<T> {
  success: true;
  data: T;
  requestId?: string;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T> | T> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiResponse<T> | T> {
    if (context.getType() !== 'http') return next.handle();

    const http = context.switchToHttp();
    const res = http.getResponse<Response>();
    const req = http.getRequest<{ requestId?: string }>();

    return next.handle().pipe(
      map((data) => {
        // Preserve empty responses (e.g. 204 No Content).
        if (res.statusCode === 204 || data === undefined) return data;
        return { success: true, data, requestId: req.requestId };
      }),
    );
  }
}
