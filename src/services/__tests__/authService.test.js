import {
  registerUser,
  loginUser,
  logoutUser,
  resetPassword,
  getCurrentUser,
  subscribeToAuthChanges
} from '../authService';

// Mock Firebase modules
jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(() => ({}))
}));

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: null
  })),
  createUserWithEmailAndPassword: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  onAuthStateChanged: jest.fn()
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(),
  getItem: jest.fn(),
  removeItem: jest.fn()
}));

// Import mocked functions to use in tests
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  onAuthStateChanged
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

describe('Auth Service', () => {
  // Clear all mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerUser', () => {
    it('should register a user successfully', async () => {
      const mockUser = { uid: '123', email: 'test@example.com' };
      createUserWithEmailAndPassword.mockResolvedValue({ user: mockUser });
      
      const result = await registerUser('test@example.com', 'password');
      
      expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
        expect.anything(),
        'test@example.com',
        'password'
      );
      expect(result).toEqual({ user: mockUser, error: null });
    });

    it('should handle registration errors', async () => {
      const mockError = new Error('Auth error');
      mockError.message = 'Email already in use';
      createUserWithEmailAndPassword.mockRejectedValue(mockError);
      
      const result = await registerUser('test@example.com', 'password');
      
      expect(result).toEqual({ user: null, error: 'Email already in use' });
    });
  });

  describe('loginUser', () => {
    it('should log in a user successfully and store token', async () => {
      const mockUser = { uid: '123', email: 'test@example.com' };
      signInWithEmailAndPassword.mockResolvedValue({ user: mockUser });
      
      const result = await loginUser('test@example.com', 'password');
      
      expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
        expect.anything(),
        'test@example.com',
        'password'
      );
      expect(result).toEqual({ user: mockUser, error: null });
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should handle login errors', async () => {
      const mockError = new Error('Auth error');
      mockError.message = 'Invalid credentials';
      signInWithEmailAndPassword.mockRejectedValue(mockError);
      
      const result = await loginUser('test@example.com', 'password');
      
      expect(result).toEqual({ user: null, error: 'Invalid credentials' });
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });
  });

  describe('logoutUser', () => {
    it('should log out a user successfully and remove token', async () => {
      signOut.mockResolvedValue();
      
      const result = await logoutUser();
      
      expect(signOut).toHaveBeenCalled();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('authToken');
      expect(result).toEqual({ success: true, error: null });
    });

    it('should handle logout errors', async () => {
      const mockError = new Error('Logout error');
      mockError.message = 'Network error';
      signOut.mockRejectedValue(mockError);
      
      const result = await logoutUser();
      
      expect(result).toEqual({ success: false, error: 'Network error' });
    });
  });

  describe('resetPassword', () => {
    it('should send password reset email successfully', async () => {
      sendPasswordResetEmail.mockResolvedValue();
      
      const result = await resetPassword('test@example.com');
      
      expect(sendPasswordResetEmail).toHaveBeenCalledWith(
        expect.anything(),
        'test@example.com'
      );
      expect(result).toEqual({ success: true, error: null });
    });

    it('should handle password reset errors', async () => {
      const mockError = new Error('Reset error');
      mockError.message = 'User not found';
      sendPasswordResetEmail.mockRejectedValue(mockError);
      
      const result = await resetPassword('test@example.com');
      
      expect(result).toEqual({ success: false, error: 'User not found' });
    });
  });

  describe('getCurrentUser', () => {
    it('should return current user if authenticated', () => {
      const mockUser = { uid: '123', email: 'test@example.com' };
      getAuth.mockReturnValue({ currentUser: mockUser });
      
      const result = getCurrentUser();
      
      expect(result).toEqual(mockUser);
    });

    it('should return null if not authenticated', () => {
      getAuth.mockReturnValue({ currentUser: null });
      
      const result = getCurrentUser();
      
      expect(result).toBeNull();
    });
  });

  describe('subscribeToAuthChanges', () => {
    it('should set up auth state change listener', () => {
      const mockCallback = jest.fn();
      const mockUnsubscribe = jest.fn();
      onAuthStateChanged.mockReturnValue(mockUnsubscribe);
      
      const result = subscribeToAuthChanges(mockCallback);
      
      expect(onAuthStateChanged).toHaveBeenCalledWith(
        expect.anything(),
        mockCallback
      );
      expect(result).toBe(mockUnsubscribe);
    });
  });
}); 