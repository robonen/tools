/**
 * @name timestamp
 * @category Utils
 * @description Returns the current timestamp
 *
 * @returns {number} The current timestamp
 *
 * @since 0.0.2
 */
export const timestamp = () => Date.now();

/**
 * @name noop
 * @category Utils
 * @description A function that does nothing
 *
 * @returns {void} Nothing
 *
 * @since 0.0.2
 */
export const noop = () => {};

export * from './files';
