import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { PortalAuthService } from '../app/service/portal-auth.service';

export const ClienteTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(PortalAuthService);
  const token = auth.getToken();

  if (!token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    })
  );
};
