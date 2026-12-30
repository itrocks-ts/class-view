import { fileOf }         from '@itrocks/class-file'
import { ObjectOrType }   from '@itrocks/class-type'
import { Type }           from '@itrocks/class-type'
import { typeOf }         from '@itrocks/class-type'
import { decorate }       from '@itrocks/decorator/class'
import { decoratorOf }    from '@itrocks/decorator/class'
import { ownDecoratorOf } from '@itrocks/decorator/class'
import { lengthOf }       from '@itrocks/length'
import { maxLengthOf }    from '@itrocks/length'
import { Binary }         from '@itrocks/property-type'
import { CompositeType }  from '@itrocks/property-type'
import { PropertyTypes }  from '@itrocks/property-type'
import { ReflectClass }   from '@itrocks/reflect'

export type Dependencies = {
	propertyOutput: <T extends object>(object: T, property: keyof T) => Promise<string>,
	requiredOf:     <T extends object>(target: Type<T>, property: keyof T) => boolean
}

const DEFAULT_REPRESENTATIVE = Symbol('defaultRepresentative')

const depends: Dependencies = {
	propertyOutput: async (object, property) => '' + await object[property],
	requiredOf:     () => true
}

const REPRESENTATIVE = Symbol('representative')

export function classRepresentativeDependsOn(dependencies: Partial<Dependencies>)
{
	Object.assign(depends, dependencies)
}

function defaultRepresentative<T extends object>(target: Type<T>)
{
	const reflection         = new ReflectClass(target)
	let   names: (keyof T)[] = []
	let   types: PropertyTypes<T> | undefined
	try {
		names = reflection.propertyNames
		if (fileOf(target)) {
			types = reflection.propertyTypes
		}
	}
	catch (error) {
		// Plain JavaScript classes can have length decorators without a declaration file.
		if (!(error instanceof Error) || !('code' in error) || (error.code !== 'ENOENT')) {
			throw error
		}
	}

	const properties = names.filter(name => {
		const type    = types?.[name]
		const members = (type instanceof CompositeType)
			? type.types
			: [type]
		if (members.some(member => member?.lead === Binary)) return false
		if (type && !members.some(member => member?.lead === String)) return true

		const length = lengthOf(target, name) ?? maxLengthOf(target, name)
		return (length === undefined) || (length <= 255)
	})
	const required = properties.filter(name => depends.requiredOf(target, name))

	return required.length
		? required
		: properties.slice(0, 3)
}

export function Representative<T extends object>(...properties: (keyof T)[])
{
	// Class files are registered after decorators run, so infer defaults on first use.
	return decorate<T>(REPRESENTATIVE, properties)
}

export function representativeOf<T extends object>(target: ObjectOrType<T>): (keyof T)[]
{
	const type     = typeOf(target)
	const declared = decoratorOf<(keyof T)[]>(type, REPRESENTATIVE, [])
	if (declared.length) return declared

	const cached = ownDecoratorOf<(keyof T)[] | undefined>(type, DEFAULT_REPRESENTATIVE, undefined)
	if (cached) return cached

	const properties = defaultRepresentative(type)
	if (fileOf(type)) {
		decorate<T>(DEFAULT_REPRESENTATIVE, properties)(type)
	}
	return properties
}

export async function representativeValueOf(target: object)
{
	return (await Promise.all(
		representativeOf(target).map(async property => await depends.propertyOutput(target, property))
	))
		.filter(async value => ('' + value).length)
		.join(' ')
}
