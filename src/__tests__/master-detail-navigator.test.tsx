/**
 * The navigator form of MasterDetailLayout: master and detail each a stack
 * when wide, one stack when narrow, the chosen item kept across the two.
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import {
  NavigationContainer,
  useNavigation,
  useRoute,
  type NavigationContainerRef,
  type ParamListBase,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  MasterDetailLayout,
  useMasterDetail,
  type MasterDetailScreen,
} from '../ui/MasterDetailLayout';

function List() {
  const { isWide, showDetail, selected } = useMasterDetail();
  const navigation = useNavigation<{ navigate: (n: string) => void }>();
  return (
    <>
      <Text>{isWide ? 'wide' : 'narrow'}</Text>
      <Text>{`selected:${(selected?.params as { id?: string })?.id ?? '-'}`}</Text>
      {['a', 'b'].map(id => (
        <Pressable
          key={id}
          accessibilityRole='button'
          onPress={() => showDetail({ name: 'Item', params: { id } })}
        >
          <Text>{`open-${id}`}</Text>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole='button'
        onPress={() => navigation.navigate('Filters')}
      >
        <Text>filters</Text>
      </Pressable>
    </>
  );
}
const Filters = () => <Text>filters-body</Text>;
function Item() {
  const { id } = useRoute().params as { id: string };
  const navigation = useNavigation<{
    navigate: (n: string) => void;
    goBack: () => void;
  }>();
  return (
    <>
      <Text>{`item-${id}`}</Text>
      <Pressable
        accessibilityRole='button'
        onPress={() => navigation.navigate('More')}
      >
        <Text>more</Text>
      </Pressable>
      <Pressable accessibilityRole='button' onPress={() => navigation.goBack()}>
        <Text>back</Text>
      </Pressable>
    </>
  );
}
const More = () => <Text>more-body</Text>;

const MASTER: MasterDetailScreen[] = [
  { name: 'List', component: List },
  { name: 'Filters', component: Filters },
];
const DETAIL: MasterDetailScreen[] = [
  { name: 'Item', component: Item },
  { name: 'More', component: More },
];

const layout = (width: number) =>
  fireEvent(screen.getByTestId('master-detail'), 'layout', {
    nativeEvent: { layout: { width, height: 800, x: 0, y: 0 } },
  });

describe('MasterDetailLayout navigator form', () => {
  it('wide: two stacks; choosing resets the detail, which pushes on its own', () => {
    const onChange = jest.fn();
    render(
      <MasterDetailLayout
        masterScreens={MASTER}
        detailScreens={DETAIL}
        emptyDetail={<Text>pick one</Text>}
        onDetailRouteChange={onChange}
      />
    );
    layout(1024);
    expect(screen.getByText('wide')).toBeTruthy();
    expect(screen.getByText('pick one')).toBeTruthy();

    fireEvent.press(screen.getByText('open-a'));
    expect(screen.getByText('item-a')).toBeTruthy();
    expect(screen.getByText('selected:a')).toBeTruthy();
    expect(onChange).toHaveBeenLastCalledWith({
      name: 'Item',
      params: { id: 'a' },
    });

    // The detail pushes within its own stack; the master stays.
    fireEvent.press(screen.getByText('more'));
    expect(screen.getByText('more-body')).toBeTruthy();
    expect(screen.getByText('open-b')).toBeTruthy();

    // The master pushes within its own stack; the detail stays.
    fireEvent.press(screen.getByText('filters'));
    expect(screen.getByText('filters-body')).toBeTruthy();
    expect(screen.getByText('more-body')).toBeTruthy();
  });

  it('wide: choosing another item resets the detail stack to it', () => {
    render(
      <MasterDetailLayout masterScreens={MASTER} detailScreens={DETAIL} />
    );
    layout(1024);
    fireEvent.press(screen.getByText('open-a'));
    fireEvent.press(screen.getByText('more'));
    fireEvent.press(screen.getByText('open-b'));
    expect(screen.getByText('item-b')).toBeTruthy();
    expect(screen.queryByText('more-body')).toBeNull();
  });

  it('narrow: one stack; choosing pushes the detail, Back clears the choice', () => {
    const onChange = jest.fn();
    render(
      <MasterDetailLayout
        masterScreens={MASTER}
        detailScreens={DETAIL}
        onDetailRouteChange={onChange}
      />
    );
    layout(390);
    expect(screen.getByText('narrow')).toBeTruthy();
    fireEvent.press(screen.getByText('open-a'));
    expect(screen.getByText('item-a')).toBeTruthy();
    expect(onChange).toHaveBeenLastCalledWith({
      name: 'Item',
      params: { id: 'a' },
    });
    fireEvent.press(screen.getByText('back'));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText('open-a')).toBeTruthy();
  });

  it('keeps the chosen item across the breakpoint, both ways', () => {
    render(
      <MasterDetailLayout masterScreens={MASTER} detailScreens={DETAIL} />
    );
    layout(1024);
    fireEvent.press(screen.getByText('open-b'));
    layout(390);
    // Pushed over the master: Back returns to the list.
    expect(screen.getByText('item-b')).toBeTruthy();
    fireEvent.press(screen.getByText('back'));
    expect(screen.getByText('narrow')).toBeTruthy();
    fireEvent.press(screen.getByText('open-b'));
    layout(1024);
    expect(screen.getByText('item-b')).toBeTruthy();
    expect(screen.getByText('selected:b')).toBeTruthy();
  });

  it('shows a detailRoute given from outside (a deep link)', () => {
    const view = render(
      <MasterDetailLayout
        masterScreens={MASTER}
        detailScreens={DETAIL}
        detailRoute={{ name: 'Item', params: { id: 'a' } }}
      />
    );
    layout(1024);
    expect(screen.getByText('item-a')).toBeTruthy();
    view.rerender(
      <MasterDetailLayout
        masterScreens={MASTER}
        detailScreens={DETAIL}
        detailRoute={{ name: 'Item', params: { id: 'b' } }}
      />
    );
    expect(screen.getByText('item-b')).toBeTruthy();
  });

  it('narrow inside a host navigator: the host reaches its screens', () => {
    const Host = createNativeStackNavigator();
    const Tab = () => (
      <MasterDetailLayout masterScreens={MASTER} detailScreens={DETAIL} />
    );
    const ref = React.createRef<NavigationContainerRef<ParamListBase>>();
    render(
      <NavigationContainer ref={ref}>
        <Host.Navigator screenOptions={{ headerShown: false }}>
          <Host.Screen name='Tab' component={Tab} />
        </Host.Navigator>
      </NavigationContainer>
    );
    layout(390);
    act(() => {
      ref.current?.navigate('Tab', { screen: 'Item', params: { id: 'b' } });
    });
    expect(screen.getByText('item-b')).toBeTruthy();
  });

  it('narrow: a new detailRoute opens in the built stack, and Back is not undone by a rotation', () => {
    const props = { masterScreens: MASTER, detailScreens: DETAIL };
    const view = render(<MasterDetailLayout {...props} detailRoute={null} />);
    layout(390);
    view.rerender(
      <MasterDetailLayout
        {...props}
        detailRoute={{ name: 'Item', params: { id: 'a' } }}
      />
    );
    expect(screen.getByText('item-a')).toBeTruthy();
    fireEvent.press(screen.getByText('back'));
    expect(screen.getByText('narrow')).toBeTruthy();
    layout(1024);
    layout(390);
    expect(screen.queryByText('item-a')).toBeNull();
    expect(screen.getByText('narrow')).toBeTruthy();
  });

  it('carries the whole detail stack across the breakpoint, both ways', () => {
    render(
      <MasterDetailLayout masterScreens={MASTER} detailScreens={DETAIL} />
    );
    layout(1024);
    fireEvent.press(screen.getByText('open-a'));
    fireEvent.press(screen.getByText('more'));
    layout(390);
    // Narrow: More over Item over the list.
    expect(screen.getByText('more-body')).toBeTruthy();
    layout(1024);
    // Wide again: the detail column is Item → More, the choice still Item.
    expect(screen.getByText('more-body')).toBeTruthy();
    expect(screen.getByText('selected:a')).toBeTruthy();
  });

  it('a bare showDetail() (a list that only reports a press) keeps the choice', () => {
    function Bare() {
      const { showDetail } = useMasterDetail();
      return (
        <Pressable accessibilityRole='button' onPress={() => showDetail()}>
          <Text>bare</Text>
        </Pressable>
      );
    }
    const master: MasterDetailScreen[] = [
      {
        name: 'List',
        component: () => (
          <>
            <List />
            <Bare />
          </>
        ),
      },
    ];
    render(
      <MasterDetailLayout masterScreens={master} detailScreens={DETAIL} />
    );
    layout(1024);
    fireEvent.press(screen.getByText('open-a'));
    fireEvent.press(screen.getByText('bare'));
    expect(screen.getByText('item-a')).toBeTruthy();
  });

  it('reports a change after it is committed, so a host may set state in it', () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    function Host() {
      const [route, setRoute] = React.useState<{
        name: string;
        params?: object;
      } | null>(null);
      return (
        <MasterDetailLayout
          masterScreens={MASTER}
          detailScreens={DETAIL}
          detailRoute={route}
          onDetailRouteChange={setRoute}
        />
      );
    }
    render(<Host />);
    layout(1024);
    fireEvent.press(screen.getByText('open-b'));
    layout(390);
    layout(1024);
    expect(screen.getByText('item-b')).toBeTruthy();
    const rendering = errors.mock.calls.filter(c =>
      /while rendering|Maximum update depth/.test(String(c[0]))
    );
    errors.mockRestore();
    expect(rendering).toEqual([]);
  });
});
