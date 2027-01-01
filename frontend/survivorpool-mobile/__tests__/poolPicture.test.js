// Pool pictures (Michael, 2027-01-01): the admin's upload and remove calls,
// and the picture's full URL for PoolMark.
jest.mock('../src/api/api', () => ({
  __esModule: true,
  default: {
    defaults: { baseURL: 'https://api.example.com/' },
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

import API from '../src/api/api';
import { poolImageUri, removePoolImage, uploadPoolImage } from '../src/api/apiService';

beforeEach(() => jest.clearAllMocks());

describe('uploadPoolImage', () => {
  it('sends the picture to the pool and returns the new URL', async () => {
    API.put.mockResolvedValue({ data: { image_url: '/pools/7/image/1-abc' } });
    await expect(uploadPoolImage(7, 'BASE64')).resolves.toEqual({ image_url: '/pools/7/image/1-abc' });
    expect(API.put).toHaveBeenCalledWith('/pools/7/image', { image: 'BASE64' });
  });

  it('passes on the server message when someone other than the admin tries', async () => {
    API.put.mockRejectedValue({ response: { status: 403, data: { detail: 'Only the pool creator can perform this action' } } });
    await expect(uploadPoolImage(7, 'BASE64')).rejects.toMatchObject({ status: 403 });
  });
});

describe('removePoolImage', () => {
  it('deletes the picture', async () => {
    API.delete.mockResolvedValue({ data: { image_url: null } });
    await expect(removePoolImage(7)).resolves.toEqual({ image_url: null });
    expect(API.delete).toHaveBeenCalledWith('/pools/7/image');
  });
});

describe('poolImageUri', () => {
  it('builds the full URL from the signed path', () => {
    expect(poolImageUri({ image_url: '/pools/7/image/1-abc' })).toBe('https://api.example.com/pools/7/image/1-abc');
  });

  it('is undefined with no picture, so PoolMark shows the format icon', () => {
    expect(poolImageUri({ image_url: null })).toBeUndefined();
    expect(poolImageUri({})).toBeUndefined();
    expect(poolImageUri(undefined)).toBeUndefined();
  });

  it('keeps a full URL as it is', () => {
    expect(poolImageUri({ image_url: 'https://cdn.example.com/p.jpg' })).toBe('https://cdn.example.com/p.jpg');
  });
});
