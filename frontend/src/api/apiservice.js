
import axiosClient from "./axiosClient";

// GET
export const getApiData = (url, config = {}) => {
  return axiosClient.get(url, config);
};

// POST
export const postApiData = (url, payload = {}, config = {}) => {
  return axiosClient.post(url, payload, config);
};

// PUT
export const putApiData = (url, payload = {}, config = {}) => {
  return axiosClient.put(url, payload, config);
};

// PATCH
export const patchApiData = (url, payload = {}, config = {}) => {
  return axiosClient.patch(url, payload, config);
};

// DELETE
export const deleteApiData = (url, config = {}) => {
  return axiosClient.delete(url, config);
};
