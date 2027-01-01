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

describe('poolMarkCorner', () => {
  // design review 2027-01-01: a 10pt corner on a 24pt box reads as a circle
  // (a person); pools stay squares at every size.
  const { poolMarkCorner } = require('../src/utils/poolMark');
  const radius = { sm: 6, md: 10, lg: 14 };
  it('uses a smaller corner on small marks', () => {
    expect(poolMarkCorner(24, radius)).toBe(6);
    expect(poolMarkCorner(32, radius)).toBe(10);
    expect(poolMarkCorner(40, radius)).toBe(10);
    expect(poolMarkCorner(56, radius)).toBe(14);
  });
});

describe('pinPool / unpinPool', () => {
  const { pinPool, unpinPool } = require('../src/api/apiService');
  it('pins and unpins the pool', async () => {
    API.put.mockResolvedValue({ data: { pool_id: 7, pinned_at: '2027-01-01T12:00:00Z' } });
    await expect(pinPool(7)).resolves.toEqual({ pool_id: 7, pinned_at: '2027-01-01T12:00:00Z' });
    expect(API.put).toHaveBeenCalledWith('/pools/7/pin');
    API.delete.mockResolvedValue({ data: { pool_id: 7, pinned_at: null } });
    await expect(unpinPool(7)).resolves.toEqual({ pool_id: 7, pinned_at: null });
    expect(API.delete).toHaveBeenCalledWith('/pools/7/pin');
  });
});

describe('reportPicture', () => {
  const { reportPicture } = require('../src/api/apiService');
  it('reports a pool picture', async () => {
    API.post.mockResolvedValue({ data: { id: 3 } });
    await expect(reportPicture({ kind: 'pool_image', poolId: 7 })).resolves.toEqual({ id: 3 });
    expect(API.post).toHaveBeenCalledWith('/reports', { kind: 'pool_image', pool_id: 7 });
  });

  it('reports a player’s photo', async () => {
    API.post.mockResolvedValue({ data: { id: 4 } });
    await reportPicture({ kind: 'avatar', userId: 12 });
    expect(API.post).toHaveBeenCalledWith('/reports', { kind: 'avatar', user_id: 12 });
  });
});
