import React from 'react';
import { RefreshControl, ScrollView, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { ContentLayout, type ContentContainerStyle } from '../ui/ContentLayout';

describe('ContentLayout', () => {
  it('renders the header, the content in a scroll view, and the footer', () => {
    render(
      <ContentLayout
        header={<Text>Header</Text>}
        footer={<Text>Footer</Text>}
        contentClassName='p-4'
      >
        <Text>Body</Text>
      </ContentLayout>
    );
    expect(screen.getByText('Header')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
    expect(screen.getByText('Footer')).toBeTruthy();
    const scroll = screen.UNSAFE_getByType(ScrollView);
    expect(scroll.props.contentContainerClassName).toBe('p-4');
  });

  it('passes the content style and offers pull to refresh only with onRefresh', () => {
    const onRefresh = jest.fn();
    const { rerender } = render(
      <ContentLayout
        header={null}
        contentContainerStyle={{ paddingBottom: 34 }}
      >
        <Text>Body</Text>
      </ContentLayout>
    );
    expect(
      screen.UNSAFE_getByType(ScrollView).props.contentContainerStyle
    ).toEqual({ paddingBottom: 34 });
    expect(screen.UNSAFE_queryByType(RefreshControl)).toBeNull();

    rerender(
      <ContentLayout header={null} onRefresh={onRefresh} refreshing>
        <Text>Body</Text>
      </ContentLayout>
    );
    const refresh = screen.UNSAFE_getByType(RefreshControl);
    expect(refresh.props.refreshing).toBe(true);
    refresh.props.onRefresh();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('renders no footer region without a footer', () => {
    render(
      <ContentLayout header={<Text>Header</Text>}>
        <Text>Body</Text>
      </ContentLayout>
    );
    expect(screen.queryByText('Footer')).toBeNull();
  });

  it('takes a plain style object, the type the web takes too', () => {
    const plain: ContentContainerStyle = { paddingBottom: 12, gap: 4 };
    render(
      <ContentLayout header={null} contentContainerStyle={plain}>
        <Text>Body</Text>
      </ContentLayout>
    );
    expect(
      screen.UNSAFE_getByType(ScrollView).props.contentContainerStyle
    ).toEqual({ paddingBottom: 12, gap: 4 });
  });
});
