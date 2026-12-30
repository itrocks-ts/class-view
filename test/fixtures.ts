import { Representative }   from '@itrocks/class-view'
import { representativeOf } from '@itrocks/class-view'
import { Length }           from '@itrocks/length'
import { MaxLength }        from '@itrocks/length'
import type { Binary }      from '@itrocks/property-type'

export class Content
{

	attachment?: Binary

	@MaxLength(256)
	body = ''

	@Length(256)
	description = ''

	image?: null | Binary

}

@Representative()
export class Article extends Content
{

	@Length(255)
	code = ''

	@MaxLength(255)
	name = ''

	number = 0

	title = ''

}

export class Draft extends Article
{}

@Representative('body', 'attachment')
export class Explicit extends Content
{}

// A lookup during module loading must not cache a selection made before Binary can be recognised.
representativeOf(Content)
