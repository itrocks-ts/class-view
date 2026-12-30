require('@itrocks/class-file/automation')

const { File }                         = require('@itrocks/class-file')
const { classRepresentativeDependsOn } = require('@itrocks/class-view')
const { representativeOf }             = require('@itrocks/class-view')
const { MaxLength }                    = require('@itrocks/length')
const assert                           = require('node:assert/strict')
const { test }                         = require('node:test')
const { Article }                      = require('./.compiled/fixtures')
const { Content }                      = require('./.compiled/fixtures')
const { Draft }                        = require('./.compiled/fixtures')
const { Explicit }                     = require('./.compiled/fixtures')

classRepresentativeDependsOn({
	requiredOf: (type, name) => (type !== Draft) && ['attachment', 'body', 'name'].includes(name)
})

test('excludes binary and long text fields even when required', () =>
{
	assert.deepEqual(representativeOf(Content), [])
	assert.deepEqual(representativeOf(new Article()), ['name'])
})

test('keeps explicitly selected fields in order', () =>
{
	assert.deepEqual(representativeOf(Explicit), ['body', 'attachment'])
})

test('takes the first three eligible fields when none are required', () =>
{
	assert.deepEqual(representativeOf(Draft), ['code', 'name', 'number'])
})

test('uses length metadata even without a TypeScript declaration', () =>
{
	class Message
	{

		body = ''

		title = ''

	}

	File(__filename)(Message)
	MaxLength(256)(Message.prototype, 'body')
	assert.deepEqual(representativeOf(Message), ['title'])
})
