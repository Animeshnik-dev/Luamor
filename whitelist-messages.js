// Kingmor public whitelist notices. Role grants must produce one role notice,
// never one message/mention per member. Counts remain in the private summary.
const scriptLabel = name => String(name).replace(/[\r\n]+/g, ' ').replace(/([\\*_~`|])/g, '\\$1');

function whitelistNotice(userId, scriptName, panelChannelId) {
  return `<@${userId}>\nYou have been whitelisted for **${scriptLabel(scriptName)}**!\nYou can access the script via this message --> <#${panelChannelId}>`;
}

// Same structure as the user notice; only the target is a role instead of a user.
function roleWhitelistNotice(roleId, scriptName, panelChannelId, confirmed, total) {
  return whitelistNotice(roleId, scriptName, panelChannelId).replace(`<@${roleId}>`, `<@&${roleId}>`);
}

const notWhitelistedMessage = 'You need to be whitelisted to get this script. If you have a script key, click on the Redeem button below to redeem it';

module.exports = { whitelistNotice, roleWhitelistNotice, notWhitelistedMessage };
