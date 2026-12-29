/**
 * The props the form and dialog components share with the web
 * @sudobility/components under the web names (@sudobility/ui contract), and
 * what each becomes on React Native.
 */
import * as React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { Text, TextInput } from 'react-native';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Label } from '../ui/Label';
import { TextArea } from '../ui/TextArea';
import { Modal } from '../ui/Modal';
import { FormModal } from '../ui/FormModal';
import {
  mapAutoCapitalize,
  mapAutoComplete,
  mapAutoCorrect,
  propsForInputType,
  webInputProps,
} from '../lib/web-input-attrs';

jest.mock('@sudobility/design', () => {
  const actual = jest.requireActual('@sudobility/design');
  return {
    ...actual,
    variants: {
      ...actual.variants,
      input: { default: () => 'mocked-input-class' },
    },
  };
});

const field = (placeholder: string) =>
  screen.getByPlaceholderText(placeholder).props;

describe('web input attributes', () => {
  it('maps each type to the keyboard and autofill defaults', () => {
    expect(propsForInputType('email')).toMatchObject({
      keyboardType: 'email-address',
      textContentType: 'emailAddress',
      autoComplete: 'email',
      autoCapitalize: 'none',
      autoCorrect: false,
    });
    expect(propsForInputType('password')).toMatchObject({
      secureTextEntry: true,
      textContentType: 'password',
    });
    expect(propsForInputType('number')).toEqual({ keyboardType: 'numeric' });
    expect(propsForInputType('tel')).toMatchObject({
      keyboardType: 'phone-pad',
    });
    expect(propsForInputType('url')).toMatchObject({ keyboardType: 'url' });
    expect(propsForInputType('search')).toMatchObject({
      enterKeyHint: 'search',
    });
    expect(propsForInputType('datetime-local')).toEqual({
      keyboardType: 'numbers-and-punctuation',
    });
    expect(propsForInputType('date')).toEqual({
      keyboardType: 'numbers-and-punctuation',
    });
    expect(propsForInputType('text')).toEqual({});
    expect(propsForInputType('checkbox')).toEqual({});
  });

  it('maps the web values of autoCapitalize, autoCorrect and autoComplete', () => {
    expect(mapAutoCapitalize('off')).toBe('none');
    expect(mapAutoCapitalize('on')).toBe('sentences');
    expect(mapAutoCapitalize('words')).toBe('words');
    expect(mapAutoCorrect('off')).toBe(false);
    expect(mapAutoCorrect('on')).toBe(true);
    expect(mapAutoCorrect(false)).toBe(false);
    expect(mapAutoComplete('shipping postal-code')).toBe('postal-code');
    expect(mapAutoComplete('on')).toBeUndefined();
    expect(mapAutoComplete('off')).toBe('off');
  });

  it('lets RN props and explicit attributes win over the type defaults', () => {
    expect(
      webInputProps(
        { type: 'email', autoCapitalize: 'words' },
        { keyboardType: 'default' }
      )
    ).toMatchObject({ keyboardType: 'default', autoCapitalize: 'words' });
  });
});

describe('Input', () => {
  it('turns type="password" into secure entry', () => {
    render(<Input placeholder='pw' type='password' />);
    expect(field('pw')).toMatchObject({
      secureTextEntry: true,
      textContentType: 'password',
      autoCapitalize: 'none',
      autoCorrect: false,
    });
  });

  it('turns type="email" into the email keyboard', () => {
    render(<Input placeholder='e' type='email' />);
    expect(field('e').keyboardType).toBe('email-address');
  });

  it('passes inputMode, enterKeyHint and the mapped web attributes', () => {
    render(
      <Input
        placeholder='x'
        inputMode='decimal'
        enterKeyHint='next'
        autoCapitalize='off'
        autoCorrect='off'
        autoComplete='one-time-code'
      />
    );
    expect(field('x')).toMatchObject({
      inputMode: 'decimal',
      enterKeyHint: 'next',
      autoCapitalize: 'none',
      autoCorrect: false,
      autoComplete: 'one-time-code',
    });
  });

  it('still forwards its ref to the TextInput', () => {
    const ref = React.createRef<TextInput>();
    render(<Input ref={ref} placeholder='r' />);
    expect(typeof ref.current?.focus).toBe('function');
  });
});

describe('Label htmlFor', () => {
  it('labels the Input with that id and focuses it on press', () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    render(
      <>
        <Label htmlFor='email'>Email</Label>
        <Input id='email' placeholder='mail' />
      </>
    );
    expect(screen.getByText('Email').props.nativeID).toBe('email-label');
    expect(field('mail')['aria-labelledby']).toBe('email-label');
    fireEvent.press(screen.getByText('Email'));
    expect(focus).toHaveBeenCalled();
    focus.mockRestore();
  });

  it('labels a TextArea too, unless it has its own aria-label', () => {
    render(
      <>
        <Label htmlFor='bio'>Bio</Label>
        <TextArea id='bio' value='' placeholder='b' />
        <TextArea id='n' aria-label='Notes' value='' placeholder='n' />
      </>
    );
    expect(field('b')['aria-labelledby']).toBe('bio-label');
    expect(field('b').id).toBe('bio');
    expect(field('n')['aria-labelledby']).toBeUndefined();
    expect(field('n')['aria-label']).toBe('Notes');
  });
});

describe('TextArea', () => {
  it('maps autoCapitalize and autoCorrect', () => {
    render(
      <TextArea
        value=''
        placeholder='t'
        autoCapitalize='on'
        autoCorrect='off'
      />
    );
    expect(field('t')).toMatchObject({
      autoCapitalize: 'sentences',
      autoCorrect: false,
    });
  });
});

describe('Button aria', () => {
  it('reports aria-expanded as the expanded state', () => {
    render(
      <Button aria-expanded='true' aria-controls='menu' type='submit'>
        Menu
      </Button>
    );
    const button = screen.getByRole('button', { name: 'Menu' });
    expect(button.props.accessibilityState).toMatchObject({ expanded: true });
  });

  it('reports aria-pressed as a checked toggle button', () => {
    render(<Button aria-pressed='mixed'>Bold</Button>);
    const button = screen.getByRole('togglebutton', { name: 'Bold' });
    expect(button.props.accessibilityState).toMatchObject({
      checked: 'mixed',
    });
  });
});

describe('Modal names', () => {
  it('labels the close button with closeAriaLabel', () => {
    render(
      <Modal isOpen onClose={jest.fn()} title='T' closeAriaLabel='Dismiss'>
        <Text>body</Text>
      </Modal>
    );
    expect(screen.getByLabelText('Dismiss')).toBeTruthy();
  });

  it('takes aria-labelledby on the panel', () => {
    const { UNSAFE_root } = render(
      <Modal isOpen onClose={jest.fn()} aria-labelledby='heading'>
        <Text>body</Text>
      </Modal>
    );
    const labelled = UNSAFE_root.findAll(
      node => node.props['aria-labelledby'] === 'heading'
    );
    expect(labelled.length).toBeGreaterThan(0);
  });
});

describe('FormModal', () => {
  it('shows savingLabel on the CTA while saving', () => {
    render(
      <FormModal
        open
        title='T'
        onClose={jest.fn()}
        onSave={jest.fn()}
        saving
        savingLabel='Storing…'
      >
        <Text>body</Text>
      </FormModal>
    );
    expect(screen.getByText('Storing…')).toBeTruthy();
  });

  it('puts className on the panel', () => {
    const { UNSAFE_root } = render(
      <FormModal open title='T' onClose={jest.fn()} className='custom-panel'>
        <Text>body</Text>
      </FormModal>
    );
    expect(
      UNSAFE_root.findAll(
        node =>
          typeof node.props.className === 'string' &&
          node.props.className.includes('custom-panel')
      ).length
    ).toBeGreaterThan(0);
  });

  it('takes web actions: ariaLabel, loadingLabel and a null variant', () => {
    const onClick = jest.fn();
    render(
      <FormModal
        open
        title='T'
        onClose={jest.fn()}
        actions={[
          { label: 'Back', onClick, ariaLabel: 'Go back', variant: null },
          { label: 'Next', loading: true, loadingLabel: 'Wait' },
        ]}
      >
        <Text>body</Text>
      </FormModal>
    );
    fireEvent.press(screen.getByLabelText('Go back'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Wait')).toBeTruthy();
  });
});
