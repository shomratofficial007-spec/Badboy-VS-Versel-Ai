import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { MarkdownText } from '@/components/MarkdownText';

describe('MarkdownText', () => {
  it('renders plain text without markdown markers', async () => {
    await render(<MarkdownText>Hello Badboy</MarkdownText>);

    expect(screen.getByText('Hello Badboy')).toBeOnTheScreen();
  });

  it('renders bold, italic and inline code segments', async () => {
    await render(<MarkdownText>{'**bold** and *italic* and `code`'}</MarkdownText>);

    expect(screen.getByText('bold')).toHaveStyle({ fontWeight: '700' });
    expect(screen.getByText('italic')).toHaveStyle({ fontStyle: 'italic' });
    expect(screen.getByText('code')).toHaveStyle({ fontFamily: 'monospace' });
  });

  it('passes the selectable flag to the root text node', async () => {
    await render(<MarkdownText selectable>Select me</MarkdownText>);

    // getByText matches the inner token Text; the root wrapper holds the prop.
    expect(screen.getByText('Select me').parent).toHaveProp('selectable', true);
  });

  it('keeps unmatched markers as literal text', async () => {
    await render(<MarkdownText>{'2 * 3 = 6'}</MarkdownText>);

    expect(screen.getByText('2 * 3 = 6')).toBeOnTheScreen();
  });
});
