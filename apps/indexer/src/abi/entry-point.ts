import { address, array, bool, bytes, bytes32, struct, uint256 } from "@subsquid/evm-codec";

import { event, func, indexed } from "./abi.support";

/** ERC-4337 EntryPoint v0.8 on Base: every Cosmo transaction is a user operation sent through it. */
export const ENTRY_POINT = "0x4337084d9e255ff0702461cf8895ce9e3b5ff108";

/** Cosmo's paymaster, the third topic of each of its operations' `UserOperationEvent`. */
export const COSMO_PAYMASTER = "0x40fd1490807886b2f8bb2b8d519d122dddf6e44e";

/** handleOps((address,uint256,bytes,bytes,bytes32,uint256,bytes32,bytes,bytes)[],address) */
export const handleOps = func("0x765e827f", {
  ops: array(
    struct({
      sender: address,
      nonce: uint256,
      initCode: bytes,
      callData: bytes,
      accountGasLimits: bytes32,
      preVerificationGas: uint256,
      gasFees: bytes32,
      paymasterAndData: bytes,
      signature: bytes,
    }),
  ),
  beneficiary: address,
});

/** UserOperationEvent(bytes32,address,address,uint256,bool,uint256,uint256) */
export const UserOperationEvent = event(
  "0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f",
  {
    userOpHash: indexed(bytes32),
    sender: indexed(address),
    paymaster: indexed(address),
    nonce: uint256,
    success: bool,
    actualGasCost: uint256,
    actualGasUsed: uint256,
  },
);

/** The account's execute(address,uint256,bytes) (SimpleAccount v0.8, behind a minimal proxy). */
export const execute = func("0xb61d27f6", {
  target: address,
  value: uint256,
  data: bytes,
});

/** The account's executeBatch((address,uint256,bytes)[]) */
export const executeBatch = func("0x34fcd5be", {
  calls: array(
    struct({
      target: address,
      value: uint256,
      data: bytes,
    }),
  ),
});
