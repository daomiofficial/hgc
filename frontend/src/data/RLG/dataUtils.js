/**
 * function to clone an object without object reference
 * @param obj the object to clone
 * @returns {*} the cloned object+6
 */
function copyObject (obj) {
  return JSON.parse(JSON.stringify(obj))
}

export { copyObject }
