import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import Feedback from '../Feedback';

// Mock theme
jest.mock('../../theme', () => ({
  colors: {
    success: 'green',
    error: 'red',
    info: 'blue',
    primary: 'purple',
  },
}));

// Mock MaterialIcons since we're using Expo
jest.mock('@expo/vector-icons', () => ({
  MaterialIcons: 'MaterialIcons',
}));

// Mock Animated
const mockStart = jest.fn();
jest.mock('react-native', () => {
  const rn = jest.requireActual('react-native');
  rn.Animated.timing = jest.fn(() => ({
    start: mockStart,
  }));
  return rn;
});

describe('Feedback', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockStart.mockClear();
  });
  
  afterEach(() => {
    jest.useRealTimers();
  });

  it('should not render when not visible', () => {
    const { queryByText } = render(
      <Feedback
        message="Test message"
        visible={false}
      />
    );
    
    expect(queryByText('Test message')).toBeNull();
  });

  it('should render success feedback', () => {
    const { getByText } = render(
      <Feedback
        type="success"
        message="Success message"
        visible={true}
      />
    );
    
    expect(getByText('Success message')).toBeTruthy();
  });

  it('should render error feedback', () => {
    const { getByText } = render(
      <Feedback
        type="error"
        message="Error message"
        visible={true}
      />
    );
    
    expect(getByText('Error message')).toBeTruthy();
  });

  it('should render info feedback', () => {
    const { getByText } = render(
      <Feedback
        type="info"
        message="Info message"
        visible={true}
      />
    );
    
    expect(getByText('Info message')).toBeTruthy();
  });

  it('should render loading feedback', () => {
    const { getByText, queryByTestId } = render(
      <Feedback
        type="loading"
        message="Loading..."
        visible={true}
      />
    );
    
    expect(getByText('Loading...')).toBeTruthy();
  });

  it('should auto-dismiss after duration', () => {
    const onDismiss = jest.fn();
    render(
      <Feedback
        message="Auto-dismiss test"
        visible={true}
        duration={1000}
        onDismiss={onDismiss}
      />
    );
    
    // Fast-forward timers
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    
    // Check if animation started to hide
    expect(mockStart).toHaveBeenCalledTimes(2); // Once to show, once to hide
  });

  it('should call onDismiss when close button is pressed', () => {
    const onDismiss = jest.fn();
    const { UNSAFE_getByProps } = render(
      <Feedback
        message="Dismissible test"
        visible={true}
        onDismiss={onDismiss}
      />
    );
    
    // Find close button and click it
    const closeButton = UNSAFE_getByProps({ name: 'close' }).parent;
    fireEvent.press(closeButton);
    
    // Animation should start to hide
    expect(mockStart).toHaveBeenCalledTimes(2); // Once to show, once to hide
  });
}); 