/**
 * =============================================================================
 *  Objective-C Runtime 公开 API 中文注释版（教学向）
 * =============================================================================
 *
 * 说明：
 * - Apple 现代 objc4 源码里已没有单独的 runtime.c，实现散落在
 *   objc-runtime.mm / objc-class.mm / objc-object.mm 等；对外统一暴露在
 *   <objc/runtime.h>（本文件按该头文件的 API 面整理）。
 * - 本文件不是可链接的实现，而是「声明 + 中文注释 + 用途 + 使用场景 + 示例」
 *   的学习笔记，方便对照 SDK 头文件阅读。
 * - 业务代码请 #import <objc/runtime.h>，不要依赖本文件编译。
 *
 * -----------------------------------------------------------------------------
 *  isa 指针为什么叫 isa？
 * -----------------------------------------------------------------------------
 * isa 不是字母缩写（不是 ISA = Instruction Set Architecture 那种）。
 * 它来自英文短语 "is a"（「是一个」），表示类型归属关系：
 *   「这个对象 is a Person」→ 对象的 isa 指向 Person 类对象。
 * Apple 文档原话大意：每个对象都有 isa，告诉 Runtime 它是哪个类的实例。
 *
 * 现代 64 位上常为 non-pointer isa：一个机器字里编码类指针 + 若干标志位
 * （关联对象、weak、deallocing 等）。读类请用 object_getClass，别手解 isa。
 *
 * 对象概念布局（教学伪代码）：
 *   struct objc_object { isa_t isa;  // 其后才是各 ivar
 *   };
 * 消息发送：objc_msgSend(obj, sel) → 经 isa 找到 Class → cache/方法列表 → IMP。
 */

#import <objc/runtime.h>
#import <objc/message.h>

#pragma mark - ========== 一、核心类型（「属性」/不透明句柄）==========

/**
 * Method —— 方法的运行时描述句柄（不透明指针）。
 * 用途：拿到 SEL、IMP、类型编码；做 swizzle / 动态替换。
 * 哪里用：Method Swizzling、AOP 埋点、调试打印方法列表。
 * 举例：
 *   Method m = class_getInstanceMethod([UIViewController class], @selector(viewDidLoad));
 *   IMP imp = method_getImplementation(m);
 */

/**
 * Ivar —— 实例变量描述。
 * 用途：名字、类型编码、相对对象起始地址的 offset。
 * 哪里用：字典转模型、归档、调试内存布局；一般业务优先用属性访问器/KVC。
 * 举例：
 *   Ivar iv = class_getInstanceVariable([Person class], "_name");
 *   ptrdiff_t off = ivar_getOffset(iv);
 */

/**
 * Category —— 分类描述（公开 API 中较少直接操作 Category 指针）。
 * 用途：Runtime 内部挂分类方法；业务侧多用 +load / 分类语法，很少拿 Category*。
 */

/**
 * objc_property_t —— @property 的运行时描述。
 * 用途：属性名、特性串（T@"NSString",C,N,V_name 等）。
 * 哪里用：模型映射、自动归档、调试。
 * 举例：
 *   objc_property_t p = class_getProperty([Person class], "name");
 *   NSLog(@"%s", property_getAttributes(p));
 */

/**
 * struct objc_method_description { SEL name; char *types; }
 * 用途：协议里声明的方法「只有名字+编码，没有 IMP」。
 * 哪里用：检查协议是否声明某方法、动态协议构建。
 */

/**
 * objc_property_attribute_t { name, value }
 * 用途：拆开属性特性（T=类型, N=nonatomic, C=copy, &=strong, W=weak, V=ivar名…）。
 * 哪里用：动态 class_addProperty / 解析 attributes。
 */

#pragma mark - ========== 二、Instance：对象级 API ==========

/**
 * object_getClass(obj)
 * 用途：读对象真实 Class（跟随 isa，处理 tagged / non-pointer isa）。
 * 哪里用：KVO 后看真实类是否变成 NSKVONotifying_XXX；与 [obj class] 对比。
 * 举例：
 *   Class real = object_getClass(person);      // 可能是 NSKVONotifying_Person
 *   Class reported = [person class];           // 仍可能报 Person（KVO 重写了 +class/-class）
 */

/**
 * object_setClass(obj, cls)
 * 用途：改对象的 isa，指向另一个类（必须布局兼容！）。
 * 哪里用：KVO isa-swizzling 内部；某些动态子类黑科技。业务慎用。
 * 举例（概念）：
 *   object_setClass(obj, NSClassFromString(@"NSKVONotifying_Person"));
 */

/**
 * object_isClass(obj)
 * 用途：判断 obj 本身是不是类/元类对象（不是实例）。
 * 哪里用：通用工具函数里区分「传进来的是实例还是 Class」。
 * 举例：
 *   if (object_isClass(obj)) { /* 当作 Class 处理 */ }
 */

/**
 * object_getIvar / object_setIvar / object_setIvarWithStrongDefault
 * 用途：按 Ivar 句柄读写成员；已知 Ivar 时比按名字的 API 快。
 * 哪里用：绕过 setter 的底层读写（注意：不触发 KVO；ARC 语义见文档）。
 * 举例：
 *   Ivar iv = class_getInstanceVariable([Person class], "_age");
 *   object_setIvar(p, iv, @(18));
 *   id v = object_getIvar(p, iv);
 */

/**
 * object_getInstanceVariable / object_setInstanceVariable*
 * 用途：按 C 字符串名字读写 ivar（内部会先查 Ivar）。
 * 哪里用：老代码、脚本式反射；新代码优先 getIvar + 缓存 Ivar。
 * 注意：ARC 下部分符号不可用（OBJC_ARC_UNAVAILABLE）。
 */

/**
 * object_copy / object_dispose
 * 用途：手动拷贝/销毁（MRC 时代）；ARC 下基本不用，且标为 ARC unavailable。
 */

#pragma mark - ========== 三、获取 Class / 类列表 ==========

/**
 * objc_getClass(name)
 * 用途：按名字取已注册类；不存在通常返回 nil（实现上可能触发加载回调）。
 * 哪里用：字符串类名工厂、插件、路由。
 * 举例：
 *   Class cls = objc_getClass("Person");
 *   id obj = [[cls alloc] init];
 */

/**
 * objc_lookUpClass(name)
 * 用途：只查已加载类，不触发 +initialize / 加载副作用（相对更「安静」）。
 * 哪里用：探测类是否存在。
 */

/**
 * objc_getRequiredClass(name)
 * 用途：必须存在，否则直接 abort —— 框架断言用。
 */

/**
 * objc_getMetaClass(name)
 * 用途：取元类（存放 + 类方法）。
 * 哪里用：给类方法做 swizzle：应操作 meta class。
 * 举例：
 *   Class meta = objc_getMetaClass("Person");
 *   Method m = class_getClassMethod([Person class], @selector(shared));
 *   // 或 class_getInstanceMethod(meta, @selector(shared));
 */

/**
 * objc_getClassList / objc_copyClassList
 * 用途：枚举进程内已注册类。
 * 哪里用：调试、统计、自动化测试注入；热路径别频繁调用。
 * 举例：
 *   unsigned int n = 0;
 *   Class *list = objc_copyClassList(&n);
 *   for (unsigned i = 0; i < n; i++) NSLog(@"%s", class_getName(list[i]));
 *   free(list);
 */

/**
 * objc_enumerateClasses(...)
 * 用途：按镜像/名前缀等条件枚举类（较新 API）。
 * 哪里用：工具链、大规模扫描。
 */

#pragma mark - ========== 四、Class：查询 ==========

/**
 * class_getName(cls)
 * 用途：类名 C 字符串。
 * 举例：NSLog(@"%s", class_getName([self class]));
 */

/**
 * class_isMetaClass(cls)
 * 用途：是否元类。
 * 举例：class_isMetaClass(object_getClass([Person class])); // YES
 */

/**
 * class_getSuperclass(cls)
 * 用途：父类；根类返回 Nil。
 * 哪里用：手动沿继承链查找；理解 [super ...] 与 superclass 链。
 */

/**
 * class_getInstanceSize(cls)
 * 用途：实例字节数（含对齐），alloc 按此分配。
 * 哪里用：理解为何 Category 不能加 ivar（会改变已编译好的布局/大小约定）。
 */

/**
 * class_getInstanceVariable / class_getClassVariable / class_copyIvarList
 * 用途：查/枚举 ivar（copy* 系列返回的缓冲要 free）。
 * 举例：
 *   unsigned int c = 0;
 *   Ivar *ivars = class_copyIvarList([Person class], &c);
 *   free(ivars);
 */

/**
 * class_getInstanceMethod / class_getClassMethod
 * 用途：沿继承链找 Method（含父类实现）。
 * 哪里用：swizzle 前取 Method；注意「找到的可能是父类的 Method」。
 * 举例：
 *   Method m = class_getInstanceMethod([MyVC class], @selector(viewDidLoad));
 */

/**
 * class_getMethodImplementation / class_getMethodImplementation_stret
 * 用途：直接拿 IMP（可能是 _objc_msgForward 转发入口）。
 * 哪里用：性能敏感的反复调用、确认是否进入转发。
 */

/**
 * class_respondsToSelector(cls, sel)
 * 用途：类是否能响应（查方法列表，不等同于实例转发后「最终能处理」的全部情况）。
 */

/**
 * class_copyMethodList(cls, &count)
 * 用途：只拷贝「本类」方法，不含父类！
 * 哪里用：打印本类方法、与父类对比。
 * 举例：见笔记 topics / tutorial-advanced #oc-list
 */

/**
 * class_conformsToProtocol / class_copyProtocolList
 * 用途：协议遵循关系。
 */

/**
 * class_getProperty / class_copyPropertyList
 * 用途：属性反射（同样主要是本类声明的）。
 */

/**
 * class_getIvarLayout / class_getWeakIvarLayout
 * 用途：GC/ARC 相关的强/弱 ivar 位图布局（底层，业务极少直接用）。
 */

#pragma mark - ========== 五、Class：修改（动态特性核心）==========

/**
 * class_addMethod(cls, name, imp, types)
 * 用途：本类没有该 SEL 时添加；已有则失败返回 NO。
 * 哪里用：swizzle 标准模板（先 add 再 replace，处理「方法在父类」的情况）。
 * 举例：
 *   class_addMethod(cls, @selector(foo), (IMP)myFoo, "v@:");
 */

/**
 * class_replaceMethod(cls, name, imp, types)
 * 用途：有则换 IMP，无则等价 addMethod。
 * 哪里用：强制挂上实现。
 */

/**
 * class_addIvar(cls, name, size, alignment, types)
 * 用途：仅能在 objc_allocateClassPair 之后、objc_registerClassPair 之前调用。
 * 哪里用：完全动态创建的类；已存在的类（含 Category）不能加 ivar。
 */

/**
 * class_addProtocol / class_addProperty / class_replaceProperty
 * 用途：运行时给类挂协议或属性元数据（属性仍通常要自己提供 getter/setter）。
 */

/**
 * class_setSuperclass —— 已废弃/危险，不要在生产使用。
 */

#pragma mark - ========== 六、动态创建类 ==========

/**
 * objc_allocateClassPair(super, name, extraBytes)
 * objc_registerClassPair(cls)
 * objc_disposeClassPair(cls)
 * 用途：运行时造子类：allocate → addMethod/addIvar/addProtocol → register。
 * 哪里用：KVO 原理同类手法；JSPatch/热修思想实验；教学 Demo。
 * 举例：
 *   Class sub = objc_allocateClassPair([NSObject class], "DynPerson", 0);
 *   class_addMethod(sub, @selector(hello), (IMP)dyn_hello, "v@:");
 *   objc_registerClassPair(sub);
 *   id o = [sub new];
 *   [o hello];
 */

/**
 * class_createInstance / objc_constructInstance / objc_destructInstance
 * 用途：更底层的实例构造/析构（通常用 [[Cls alloc] init]）。
 */

/**
 * objc_duplicateClass / objc_getFutureClass
 * 用途：复制类、占位未来类（框架/桥接场景，业务少见）。
 */

#pragma mark - ========== 七、Method 操作 ==========

/**
 * method_getName / method_getImplementation / method_getTypeEncoding
 * 用途：SEL / IMP / 编码串（如 "v@:@"）。
 * 举例：
 *   SEL s = method_getName(m);
 *   const char *t = method_getTypeEncoding(m);
 */

/**
 * method_getNumberOfArguments / method_copyReturnType / method_copyArgumentType
 * method_getReturnType / method_getArgumentType / method_getDescription
 * 用途：解析签名；动态调用、NSInvocation 辅助。
 * 注意：copy* 返回的 C 字符串要 free。
 */

/**
 * method_setImplementation(m, imp)
 * 用途：直接改 Method 的 IMP，返回旧 IMP。
 * 哪里用：Hook；记得处理缓存失效问题（Runtime 一般会处理）。
 */

/**
 * method_exchangeImplementations(m1, m2)
 * 用途：交换两个 Method 的 IMP —— Swizzle 最常见写法。
 * 哪里用：+load + dispatch_once 里交换。
 * 举例：
 *   method_exchangeImplementations(
 *       class_getInstanceMethod(cls, @selector(viewDidAppear:)),
 *       class_getInstanceMethod(cls, @selector(md_viewDidAppear:)));
 *   // 交换后 [self md_viewDidAppear:] 实际进原实现
 */

#pragma mark - ========== 八、Ivar / Property ==========

/**
 * ivar_getName / ivar_getTypeEncoding / ivar_getOffset
 * 用途：成员名、类型、字节偏移（自己算指针时用；对象内布局敏感）。
 */

/**
 * property_getName / property_getAttributes
 * property_copyAttributeList / property_copyAttributeValue
 * 用途：解析 @property；attributes 例：T@"NSString",C,N,V_name
 * 举例：
 *   NSLog(@"%s", property_getAttributes(class_getProperty(cls, "name")));
 */

#pragma mark - ========== 九、Protocol ==========

/**
 * objc_getProtocol / objc_copyProtocolList
 * protocol_getName / protocol_isEqual / protocol_conformsToProtocol
 * protocol_getMethodDescription / protocol_copyMethodDescriptionList
 * protocol_getProperty / protocol_copyPropertyList(2) / protocol_copyProtocolList
 * 用途：协议反射与动态构建协议。
 * 哪里用：检查可选方法、模块化接口发现。
 */

/**
 * objc_allocateProtocol / objc_registerProtocol
 * protocol_addMethodDescription / protocol_addProtocol / protocol_addProperty
 * 用途：运行时创建协议（先 allocate，填充，再 register；之后不可改）。
 */

#pragma mark - ========== 十、SEL ==========

/**
 * sel_registerName / sel_getName / sel_isEqual 等（部分在 objc.h）
 * 用途：字符串 ↔ SEL；SEL 在进程内对同名唯一。
 * 举例：
 *   SEL sel = sel_registerName("setName:");
 *   BOOL eq = sel_isEqual(sel, @selector(setName:));
 */

#pragma mark - ========== 十一、关联对象 ==========

/**
 * objc_AssociationPolicy
 *   ASSIGN / RETAIN_NONATOMIC / COPY_NONATOMIC / RETAIN / COPY
 * 用途：侧表存储策略，模拟 Category「属性」。
 *
 * objc_setAssociatedObject(obj, key, value, policy)
 * objc_getAssociatedObject(obj, key)
 * objc_removeAssociatedObjects(obj)  // 清空该对象全部关联，慎用
 *
 * 哪里用：Category 伪属性、临时绑定上下文、挂观察者辅助数据。
 * 举例：
 *   static const void *kKey = &kKey;
 *   objc_setAssociatedObject(view, kKey, @"header", OBJC_ASSOCIATION_COPY_NONATOMIC);
 *   NSString *v = objc_getAssociatedObject(view, kKey);
 */

#pragma mark - ========== 十二、弱引用底层 / Block→IMP ==========

/**
 * objc_loadWeak / objc_storeWeak
 * 用途：__weak 的底层读写（编译器生成调用）；业务几乎不直接写。
 */

/**
 * imp_implementationWithBlock / imp_getBlock / imp_removeBlock
 * 用途：把 block 变成 IMP，再 class_addMethod。
 * 哪里用：动态方法、消息转发里临时补实现。
 * 举例：
 *   IMP imp = imp_implementationWithBlock(^(id self, NSString *n){ NSLog(@"%@", n); });
 *   class_addMethod(cls, @selector(setName:), imp, "v@:@");
 */

#pragma mark - ========== 十三、消息转发钩子 / 镜像 ==========

/**
 * objc_setForwardHandler
 * 用途：自定义 _objc_msgForward 行为（极底层）。
 */

/**
 * objc_enumerationMutation / objc_setEnumerationMutationHandler
 * 用途：fast enumeration 时集合被变会崩；可设 handler。
 */

/**
 * class_getImageName / objc_copyImageNames / objc_copyClassNamesForImage
 * 用途：类属于哪个 dylib/镜像；插件、排查重复符号。
 */

/**
 * objc_setHook_getImageName / objc_setHook_getClass / objc_addLoadImageFunc
 * 用途：Runtime hook（调试/工具）；应用层谨慎。
 */

#pragma mark - ========== 十四、和 isa / 消息发送的关系（串联）==========

/**
 * 典型路径：
 *   [person setName:@"Ada"]
 *     → objc_msgSend(person, @selector(setName:), @"Ada")
 *     → 从 person 的 isa 得到 Class
 *     → 查 cache → 未命中则 lookUpImpOrForward（本类方法列表→父类…）
 *     → 找到则写入 cache 并跳 IMP；否则进入转发：
 *          resolveInstanceMethod: → forwardingTargetForSelector: → methodSignature/forwardInvocation:
 *
 * 相关公开入口多在 <objc/message.h>：objc_msgSend / objc_msgSendSuper 等。
 */

#pragma mark - ========== 十五、面试高频「属性」对照（结构直觉）==========

/**
 * 教学向（非保证与当前 ABI 一字不差）：
 *
 * objc_object { isa_t isa; }
 * objc_class  {
 *   Class isa;           // 类的 isa → 元类
 *   Class superclass;
 *   cache_t cache;       // SEL→IMP 热点缓存
 *   class_data_bits_t bits; // 指向 class_rw_t …
 * }
 * class_ro_t：编译期只读（方法列表初值、ivar 布局、属性、协议…）
 * class_rw_t：运行期可写（分类方法合并、后挂信息…）
 *
 * 这解释了：
 * - 为何能 Category 加方法（进 rw）却不能加 ivar（布局在 ro / 已分配对象）
 * - 为何 KVO 要新建子类并 object_setClass（改 isa）
 */

// ---------------------------------------------------------------------------
// 最小可运行示意（请放进 App 里试，勿直接编译本注释文件）
// ---------------------------------------------------------------------------
#if 0
#import <Foundation/Foundation.h>
#import <objc/runtime.h>

@interface Person : NSObject
@property (nonatomic, copy) NSString *name;
@end
@implementation Person
@end

static void demo(void) {
    Person *p = [Person new];
    NSLog(@"class=%@ real=%@", [p class], object_getClass(p));

    unsigned int n = 0;
    objc_property_t *props = class_copyPropertyList([Person class], &n);
    for (unsigned i = 0; i < n; i++) {
        NSLog(@"prop %s attrs=%s", property_getName(props[i]), property_getAttributes(props[i]));
    }
    free(props);

    static const void *k = &k;
    objc_setAssociatedObject(p, k, @"tag", OBJC_ASSOCIATION_COPY_NONATOMIC);
    NSLog(@"assoc=%@", objc_getAssociatedObject(p, k));
}
#endif
