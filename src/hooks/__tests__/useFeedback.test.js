import { renderHook, act } from '@testing-library/react-native';
import useFeedback from '../useFeedback';

describe('useFeedback', () => {
  it('should initialize with default values', () => {
    const { result } = renderHook(() => useFeedback());
    
    expect(result.current.feedback).toEqual({
      visible: false,
      message: '',
      type: 'info',
      duration: 3000,
    });
  });

  it('should show feedback with showFeedback method', () => {
    const { result } = renderHook(() => useFeedback());
    
    act(() => {
      result.current.showFeedback('Test message', 'success', 5000);
    });
    
    expect(result.current.feedback).toEqual({
      visible: true,
      message: 'Test message',
      type: 'success',
      duration: 5000,
    });
  });

  it('should show success feedback', () => {
    const { result } = renderHook(() => useFeedback());
    
    act(() => {
      result.current.showSuccess('Success message');
    });
    
    expect(result.current.feedback).toEqual({
      visible: true,
      message: 'Success message',
      type: 'success',
      duration: 3000,
    });
  });

  it('should show error feedback', () => {
    const { result } = renderHook(() => useFeedback());
    
    act(() => {
      result.current.showError('Error message');
    });
    
    expect(result.current.feedback).toEqual({
      visible: true,
      message: 'Error message',
      type: 'error',
      duration: 3000,
    });
  });

  it('should show info feedback', () => {
    const { result } = renderHook(() => useFeedback());
    
    act(() => {
      result.current.showInfo('Info message');
    });
    
    expect(result.current.feedback).toEqual({
      visible: true,
      message: 'Info message',
      type: 'info',
      duration: 3000,
    });
  });

  it('should show loading feedback', () => {
    const { result } = renderHook(() => useFeedback());
    
    act(() => {
      result.current.showLoading('Loading message');
    });
    
    expect(result.current.feedback).toEqual({
      visible: true,
      message: 'Loading message',
      type: 'loading',
      duration: 0,
    });
  });

  it('should hide feedback', () => {
    const { result } = renderHook(() => useFeedback());
    
    // First show feedback
    act(() => {
      result.current.showFeedback('Test message');
    });
    
    expect(result.current.feedback.visible).toBe(true);
    
    // Then hide it
    act(() => {
      result.current.hideFeedback();
    });
    
    expect(result.current.feedback.visible).toBe(false);
    // Other properties should remain the same
    expect(result.current.feedback.message).toBe('Test message');
  });
}); 