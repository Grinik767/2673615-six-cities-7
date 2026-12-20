import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { toast } from 'react-toastify';

import { Token } from './utils';
import { ApiRoute, HttpCode } from './const';

export const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
const REQUEST_TIMEOUT = 5000;

export const createAPI = (onUnauthorized: () => void): AxiosInstance => {
  const api = axios.create({
    baseURL: BACKEND_URL,
    timeout: REQUEST_TIMEOUT,
  });

  api.interceptors.request.use(
    (config: AxiosRequestConfig) => {
      const token = Token.get();

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    }
  );

  api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const token = Token.get();
      if (error.response?.status === HttpCode.NoAuth && token && error.config?.headers?.Authorization === `Bearer ${token}`) {
        onUnauthorized();
      }
      const isSessionCheck = error.config?.method === 'get' && error.config?.url === ApiRoute.Login;
      if (!isSessionCheck || error.response?.status !== HttpCode.NoAuth) {
        toast.warn(error.response?.data?.message || error.message);
      }

      return Promise.reject(error);
    }
  );

  return api;
};
