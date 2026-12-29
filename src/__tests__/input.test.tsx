import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { Input } from '../ui/Input';

// Mock @sudobility/design
jest.mock('@sudobility/design', () => ({
  variants: {
    input: {
      default: () => 'mocked-input-class',
    },
  },
}));

describe('Input', () => {
  it('renders with placeholder', () => {
    render(<Input placeholder='Enter text' />);
    expect(screen.getByPlaceholderText('Enter text')).toBeTruthy();
  });

  it('displays the current value', () => {
    render(<Input value='Hello' />);
    expect(screen.getByDisplayValue('Hello')).toBeTruthy();
  });

  it('calls onChangeText when text changes', () => {
    const onChangeText = jest.fn();
    render(<Input placeholder='Type here' onChangeText={onChangeText} />);
    fireEvent.changeText(screen.getByPlaceholderText('Type here'), 'New text');
    expect(onChangeText).toHaveBeenCalledWith('New text');
  });

  it('calls onChange with e.target.value', () => {
    const onChange = jest.fn();
    render(<Input placeholder='Type here' name='email' onChange={onChange} />);
    fireEvent.changeText(screen.getByPlaceholderText('Type here'), 'a@b.c');
    const event = onChange.mock.calls[0][0];
    expect(event.type).toBe('change');
    expect(event.target).toMatchObject({ value: 'a@b.c', name: 'email' });
  });

  it('reports Enter once on a single-line field, from the submit', () => {
    const onKeyDown = jest.fn();
    render(<Input placeholder='Enter' value='done' onKeyDown={onKeyDown} />);
    const input = screen.getByPlaceholderText('Enter');
    fireEvent(input, 'keyPress', { nativeEvent: { key: 'Enter' } });
    fireEvent(input, 'submitEditing', { nativeEvent: { text: 'done' } });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onKeyDown.mock.calls[0][0]).toMatchObject({
      key: 'Enter',
      target: { value: 'done' },
    });
  });

  it('reports other keys from the key press', () => {
    const onKeyDown = jest.fn();
    render(<Input placeholder='Keys' onKeyDown={onKeyDown} />);
    fireEvent(screen.getByPlaceholderText('Keys'), 'keyPress', {
      nativeEvent: { key: 'Backspace' },
    });
    expect(onKeyDown.mock.calls[0][0].key).toBe('Backspace');
  });

  it('gives onBlur the final text', () => {
    const onBlur = jest.fn();
    render(<Input placeholder='Blur' onBlur={onBlur} />);
    const input = screen.getByPlaceholderText('Blur');
    fireEvent.changeText(input, 'typed');
    fireEvent(input, 'blur', { nativeEvent: {} });
    expect(onBlur.mock.calls[0][0].target.value).toBe('typed');
  });

  it('is not editable when disabled', () => {
    render(<Input placeholder='Disabled' disabled />);
    const input = screen.getByPlaceholderText('Disabled');
    expect(input.props.editable).toBe(false);
  });

  it('is not editable when editable is false', () => {
    render(<Input placeholder='Read only' editable={false} />);
    const input = screen.getByPlaceholderText('Read only');
    expect(input.props.editable).toBe(false);
  });

  it('sets disabled accessibility state when disabled', () => {
    render(<Input placeholder='Disabled' disabled />);
    const input = screen.getByPlaceholderText('Disabled');
    expect(input.props.accessibilityState).toEqual({ disabled: true });
  });

  it('calls onFocus and onBlur handlers', () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    render(
      <Input placeholder='Focus test' onFocus={onFocus} onBlur={onBlur} />
    );
    const input = screen.getByPlaceholderText('Focus test');
    fireEvent(input, 'focus');
    expect(onFocus).toHaveBeenCalledTimes(1);
    fireEvent(input, 'blur');
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('renders with error state without crashing', () => {
    render(<Input placeholder='Error input' error />);
    expect(screen.getByPlaceholderText('Error input')).toBeTruthy();
  });

  it('passes through TextInput props', () => {
    render(
      <Input
        placeholder='Email'
        keyboardType='email-address'
        autoCapitalize='none'
      />
    );
    const input = screen.getByPlaceholderText('Email');
    expect(input.props.keyboardType).toBe('email-address');
    expect(input.props.autoCapitalize).toBe('none');
  });
});
