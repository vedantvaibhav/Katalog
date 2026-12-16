import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderPosts, parseFrontMatter } from './order.js';

test('orderPosts sorts drafts last, then by order, then by title', () => {
    const posts = orderPosts([
        { draft: true, order: 1, title: 'A' },
        { draft: false, order: 5, title: 'B' },
        { draft: false, order: 5, title: 'A' },
        { draft: false, order: 2, title: 'Z' }
    ]);
    assert.deepEqual(posts.map((p) => p.title), ['Z', 'A', 'B', 'A']);
    assert.equal(posts[3].draft, true);
});

test('orderPosts gives each post its own picture, in order', () => {
    const posts = orderPosts([1, 2, 3].map((n) => ({ draft: false, order: n, title: `T${n}` })));
    assert.deepEqual(posts.map((p) => p.thumb), ['/journal/j01.jpg', '/journal/j02.jpg', '/journal/j03.jpg']);
});

test('parseFrontMatter reads quoted values', () => {
    const { data, body } = parseFrontMatter('---\ntitle: "Hi \\"there\\""\norder: 3\n---\nBody');
    assert.equal(data.title, 'Hi "there"');
    assert.equal(data.order, '3');
    assert.equal(body, 'Body');
});
